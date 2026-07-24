// Single source of clinical content: the knowledge base lives in
// files/breast_cancer_kb.json (see CLAUDE.md). Nothing in the app should
// duplicate biomarker facts, decisions, or rules — it should read them from here.
import kb from '../../files/breast_cancer_kb.json'

export default kb
