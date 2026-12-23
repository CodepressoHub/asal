# Roadmap

[Back to the README](../README.md)

## Future Plan

Not built yet, roughly in priority order:

1. **Billing.** Plans are changed by editing the database. Add Stripe or Billplz,
   plan upgrade and downgrade, invoices and trial periods.
2. **Account lifecycle.** Email verification, password reset, invitations by
   email instead of an admin-set password, and removing or deactivating members.
3. **Deeper tenancy.** Scope learn progress and certificates per organisation,
   per-organisation subdomains, an operator console across tenants, and audit logs.
4. **Search quality at scale.** A vector index (for example pgvector) instead of
   PHP cosine, reranking, background queue jobs for embedding and OCR, and a
   re-index command when the embedding model changes.
5. **Answer generation.** Optional local answer model through Ollama so no
   document text leaves the server, plus streaming answers.
6. **Product polish.** A dedicated short promo clip (the landing video is a copy
   of the first lesson), more lessons for the remaining modules, usage analytics
   per organisation, and an admin dashboard.
7. **Operations.** Add Ollama and the `EMBEDDINGS_*` settings to
   `docker-compose.yml`, backups and monitoring.
8. **Retrieval evaluation.** There is only a small first benchmark (`php artisan asal:benchmark`). Build a
   small labelled question set over the seeded English and Malay circulars and
   report Precision@K, Recall@K and MRR for retrieval, then faithfulness and
   answer relevance for generation, scored separately so a bad answer can be
   traced to retrieval or to the model. Run it whenever the embedding model,
   chunk size or scoring changes.
9. **Hybrid retrieval.** Replace the hand-rolled keyword score with BM25 and
   fuse it with the embedding score (for example reciprocal rank fusion), then
   add MMR to reduce near-duplicate passages and metadata filters (document
   type, approval state, date). Measure each change against item 8 before
   keeping it.
10. **Advanced RAG techniques.** Try only if evaluation shows a gap: multi-query
    rewriting for vague questions, parent-child retrieval (match small chunks,
    send the surrounding section to the model), and semantic chunking along
    headings instead of fixed 60-word windows. Agentic RAG, Self-RAG and
    GraphRAG are probably overkill at hundreds of documents.
11. **GraphQL (to consider, not committed).** The data is nested (organisation,
   documents, answers, citations, source passage and page), so one query could
   replace several REST calls on the history and citation screens. Add it
   alongside the existing REST routes rather than replacing them, for example
   with Lighthouse, starting with one read-only query. Resolvers must keep every
   field scoped to the user's organisation, and the tenancy tests (another
   organisation's documents return 404) should be repeated against the GraphQL
   endpoint. Worth doing only if the REST responses prove awkward, since the
   current API works.
