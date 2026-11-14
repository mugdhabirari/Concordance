import { XMLParser } from 'fast-xml-parser';

const EUTILS_BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';

function getApiKey() {
  return process.env.NCBI_API_KEY || null;
}

function textContent(value) {
  if (value == null) return null;
  if (typeof value === 'object') return value['#text'] ?? null;
  return String(value);
}

export async function searchPubmed(query, limit = 10) {
  if (!query || !query.trim()) return [];
  const apiKey = getApiKey();
  const esearchUrl = `${EUTILS_BASE}/esearch.fcgi?db=pubmed&term=${encodeURIComponent(
    query
  )}&retmax=${limit}&retmode=json${apiKey ? `&api_key=${apiKey}` : ''}`;

  const res = await fetch(esearchUrl);
  if (!res.ok) throw new Error(`esearch failed: ${res.status}`);
  const data = await res.json();
  const idlist = (data?.esearchresult?.idlist) || [];
  if (!idlist.length) return [];

  const efetchUrl = `${EUTILS_BASE}/efetch.fcgi?db=pubmed&id=${idlist.join(',')}&retmode=xml${apiKey ? `&api_key=${apiKey}` : ''}`;
  const efetchRes = await fetch(efetchUrl);
  if (!efetchRes.ok) throw new Error(`efetch failed: ${efetchRes.status}`);
  const xml = await efetchRes.text();

  const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '' });
  const parsed = parser.parse(xml);

  const articles = parsed?.PubmedArticleSet?.PubmedArticle || [];
  const list = Array.isArray(articles) ? articles : [articles];

  const results = list.map((a) => {
    try {
      const pmid = textContent(a?.MedlineCitation?.PMID);
      const article = a?.MedlineCitation?.Article || {};
      const title = textContent(article?.ArticleTitle);
      const journal = article?.Journal?.Title || article?.Journal?.ISOAbbreviation || null;

      // authors
      let authors = [];
      const authorList = article?.AuthorList?.Author || [];
      const al = Array.isArray(authorList) ? authorList : [authorList];
      authors = al
        .filter((au) => au && (au.ForeName || au.LastName))
        .map((au) => {
          if (au.ForeName && au.LastName) return `${au.ForeName} ${au.LastName}`;
          if (au.LastName) return au.LastName;
          return null;
        })
        .filter(Boolean);

      // pub date
      const pubDate = (article?.Journal?.JournalIssue?.PubDate) || article?.Journal?.JournalIssue || {};
      const year = pubDate?.Year || (pubDate?.MedlineDate ? String(pubDate.MedlineDate).split(' ')[0] : null);

      // abstract
      let abstract = null;
      if (article?.Abstract) {
        const at = article.Abstract.AbstractText;
        if (Array.isArray(at)) abstract = at.map((t) => (typeof t === 'object' ? t['#text'] || '' : t)).join('\n');
        else if (typeof at === 'object') abstract = at['#text'] || null;
        else abstract = at || null;
      }

      // DOI and publication types
      let doi = null;
      const pubTypes = [];
      const pubTypeList = article?.PublicationTypeList?.PublicationType || [];
      const ptl = Array.isArray(pubTypeList) ? pubTypeList : [pubTypeList];
      ptl.forEach((pt) => { if (pt) pubTypes.push(typeof pt === 'string' ? pt : pt['#text'] || String(pt)); });

      // try PubmedData for ArticleId with doi
      const pubmedData = a?.PubmedData || {};
      const articleIdList = pubmedData?.ArticleIdList?.ArticleId || [];
      const ail = Array.isArray(articleIdList) ? articleIdList : [articleIdList];
      ail.forEach((id) => {
        if (!id) return;
        const idStr = (typeof id === 'object' && id['#text'] != null) ? id['#text'] : (typeof id === 'string' ? id : null);
        const idType = (id && id?.['IdType']) || id?.IdType || id?.idtype || null;
        const normalizedId = idStr == null ? null : String(idStr);
        if ((typeof idType === 'string' && idType.toLowerCase() === 'doi') || (normalizedId && normalizedId.startsWith('10.'))) doi = normalizedId;
      });

      return {
        pmid: String(pmid || ''),
        title: title || '',
        authors,
        year: year || null,
        journal: journal || null,
        doi: doi || null,
        publicationType: pubTypes,
        abstract: abstract || null,
        retrievalDate: new Date().toISOString(),
        researchCandidate: true
      };
    } catch (err) {
      return null;
    }
  }).filter(Boolean);

  return results;
}

export default { searchPubmed };
