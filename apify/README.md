# Raspagem de influencers · Roga Wellness Day (07/11/2026)

## Passo a passo no Apify
1. **apify/instagram-hashtag-scraper** com `inputs/1_hashtags_instagram.json` → exporte em JSON (`hashtags.json`).
2. **apify/instagram-search-scraper** com `inputs/2_search_instagram.json` → exporte (`search.json`).
3. Gere a lista de usernames:
   `python rank_influencers.py usernames hashtags.json search.json > usernames.txt`
4. **apify/instagram-profile-scraper** colando o `usernames.txt` em `usernames` → exporte (`profiles.json`).
5. Ranking:
   `python rank_influencers.py rank profiles.json > ranking.csv`
6. (Opcional) **clockworks/tiktok-scraper** com `inputs/3_tiktok.json` para achar criadores no TikTok e procurá-los no Instagram.

O ranking só considera perfis entre 50 mil e 2 milhões de seguidores (`MIN_FOLLOWERS`/`MAX_FOLLOWERS` no script)
e pontua: engajamento, link/cupom de afiliado na bio, posts com cupom, frequência de #publi, região SP,
aderência ao nicho, marcas premium citadas e sinais de público 30-55 (mãe, médica, executiva, longevidade, marca própria); contas >1M com engajamento <1% perdem pontos. Revise manualmente o top 30 antes de convidar.

## Teste econômico · micro influenciadores na região de Atibaia
Antes de rodar, preencha `ja_contatados.txt` (um @ por linha) com quem já foi abordado.

1. **apify/instagram-hashtag-scraper** com `inputs/4_teste_atibaia_hashtags.json` (10 hashtags × 40 posts = até 400 posts) → `atibaia_hashtags.json`.
2. (Opcional) **apify/instagram-search-scraper** com `inputs/5_teste_atibaia_search.json` → `atibaia_search.json`.
3. Usernames já sem os contatados (economiza no profile scraper):
   `python rank_influencers.py usernames atibaia_hashtags.json atibaia_search.json --excluir ja_contatados.txt > usernames.txt`
   Rode no profile scraper só os primeiros ~100 do arquivo no teste.
4. Ranking micro (3 mil a 60 mil seguidores, bônus região Atibaia/Bragança/Mairiporã/etc.):
   `python rank_influencers.py rank profiles.json --micro --excluir ja_contatados.txt > ranking_atibaia.csv`

Se o teste trouxer bons nomes, aumente `resultsLimit` e adicione hashtags (`nazarepaulista`, `piracaia`, `itatiba`, `jarinu`, `bomjesusdosperdoes`).
