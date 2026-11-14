import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { searchPubmed } from './pubmedClient.js';

const sampleEsearch = { esearchresult: { idlist: ['12345'] } };

const sampleEfetch = `<?xml version="1.0"?>
<PubmedArticleSet>
  <PubmedArticle>
    <MedlineCitation>
      <PMID Version="1">12345</PMID>
      <Article>
        <ArticleTitle>Sample Title</ArticleTitle>
        <Abstract>
          <AbstractText>Sample abstract text.</AbstractText>
        </Abstract>
        <AuthorList>
          <Author>
            <LastName>Smith</LastName>
            <ForeName>Jane</ForeName>
          </Author>
        </AuthorList>
        <Journal>
          <Title>Journal of Testing</Title>
          <JournalIssue>
            <PubDate>
              <Year>2021</Year>
            </PubDate>
          </JournalIssue>
        </Journal>
      </Article>
    </MedlineCitation>
    <PubmedData>
      <ArticleIdList>
        <ArticleId IdType="pubmed">12345</ArticleId>
        <ArticleId IdType="doi">10.1000/testdoi</ArticleId>
      </ArticleIdList>
    </PubmedData>
  </PubmedArticle>
</PubmedArticleSet>`;

describe('PubMed client', () => {
  let originalFetch;
  beforeEach(() => {
    originalFetch = global.fetch;
  });
  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('parses esearch and efetch results into structured objects', async () => {
    const calls = [];
    global.fetch = vi.fn((url) => {
      calls.push(String(url));
      if (url.includes('esearch.fcgi')) {
        return Promise.resolve({ ok: true, json: () => Promise.resolve(sampleEsearch) });
      }
      if (url.includes('efetch.fcgi')) {
        return Promise.resolve({ ok: true, text: () => Promise.resolve(sampleEfetch) });
      }
      return Promise.resolve({ ok: false, status: 404 });
    });

    const results = await searchPubmed('dummy query', 1);
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    const r = results[0];
    expect(r.pmid).toBe('12345');
    expect(r.title).toBe('Sample Title');
    expect(r.authors).toContain('Jane Smith');
    expect(r.journal).toBe('Journal of Testing');
    expect(r.doi).toBe('10.1000/testdoi');
    expect(r.abstract).toContain('Sample abstract text.');
    expect(r.researchCandidate).toBe(true);
  });
});
