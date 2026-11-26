"""Rankeia influencers para o Roga Wellness Day a partir dos exports JSON do Apify.

Uso:
  # 1) Extrai usernames dos posts de hashtag/busca (para rodar no instagram-profile-scraper)
  python rank_influencers.py usernames hashtag_posts.json [search.json ...] > usernames.txt

  # 2) Rankeia os perfis exportados pelo apify/instagram-profile-scraper
  python rank_influencers.py rank profiles.json > ranking.csv

  Opções (em qualquer posição):
    --micro               faixa de micro (3 mil a 60 mil) e bônus para região de Atibaia
    --excluir arquivo.txt remove perfis já contatados (um @ por linha)
    --local               (usernames) só posts que citam a região de Atibaia
"""
import csv
import json
import re
import sys
from collections import Counter

MIN_FOLLOWERS = 50_000
MAX_FOLLOWERS = 2_000_000
MICRO_MIN, MICRO_MAX = 3_000, 60_000

ATIBAIA_REGION = re.compile(
    r"atibaia|bragan[cç]a|nazar[eé] paulista|piracaia|mairipor[aã]|jarinu|"
    r"bom jesus dos perd[oõ]es|itatiba|joan[oó]polis|extrema|campo limpo paulista|"
    r"vargem|tuiuti|morungaba|jundia[ií]|franco da rocha|caieiras",
    re.I,
)

AFFILIATE_BIO = re.compile(
    r"cupom|c[oó]digo|use meu|link na bio|desconto|%\s*off|afiliad|"
    r"linktr\.ee|beacons|hotmart|kiwify|eduzz|monetizze|amzn|amazon|"
    r"lnk\.bio|bio\.site|taplink",
    re.I,
)
PUBLI = re.compile(r"#publi|#ad\b|#publicidade|parceria|publipost|cupom|c[oó]digo\s+\w+", re.I)
COUPON_CAPTION = re.compile(r"cupom|c[oó]digo|use o|link na bio|%\s*off|desconto", re.I)
SP_REGION = re.compile(
    r"\bsp\b|s[aã]o paulo|campinas|atibaia|jundia[ií]|alphaville|"
    r"granja viana|bragan[cç]a|s[aã]o jos[eé] dos campos|valinhos|vinhedo|"
    r"santana de parna[ií]ba|barueri|santos|sorocaba",
    re.I,
)
NICHE = re.compile(
    r"yoga|pilates|funcional|corrida|maratona|trail|banho de gelo|cold|"
    r"breath|respira|medita|biohack|longevidade|sauna|sound|bem[- ]estar|"
    r"wellness|nutri|sa[uú]de|skincare|fit|treino|personal|beach tennis",
    re.I,
)
# Sinais de público 30-55 anos com renda (mulher madura, profissional, mãe)
MATURE_AUDIENCE = re.compile(
    r"m[aã]e d[eao]|maternidade|filhos|executiva|empres[aá]ria|fundadora|ceo|"
    r"m[eé]dica|dermato|nutr[oó]loga|endocrino|fisioterapeuta|psic[oó]loga|"
    r"menopausa|climat[eé]rio|40\+|50\+|longevidade|reposi[cç][aã]o hormonal|"
    r"marca pr[oó]pria|@\w+(store|shop|oficial)",
    re.I,
)
PREMIUM_BRANDS = re.compile(
    r"alo\b|aloyoga|lululemon|track\s*&?\s*field|trackandfield|\blive!|"
    r"wellhub|gympass|garmin|whoop|oura|oakley|fasano|botanique|kurotel|"
    r"txai|club med|smartfit|bodytech|technogym|on running|hoka|asics",
    re.I,
)


def load(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return data if isinstance(data, list) else [data]


def load_excluded(path):
    if not path:
        return set()
    with open(path, encoding="utf-8") as f:
        return {l.strip().lstrip("@").lower() for l in f
                if l.strip() and not l.strip().startswith("#")}


def cmd_usernames(paths, excluded=frozenset(), micro=False, local=False):
    counts = Counter()
    for path in paths:
        for item in load(path):
            name = item.get("ownerUsername") or item.get("username")
            text = " ".join(filter(None, [item.get("caption"), item.get("locationName"),
                                          item.get("ownerFullName"), item.get("fullName")]))
            if local and not ATIBAIA_REGION.search(text):
                continue  # descarta virais estrangeiros que o Instagram mistura em hashtags pequenas
            if name and name.lower() not in excluded:
                counts[name] += 1
    for name, _ in counts.most_common():
        print(name)


def score_profile(p, micro=False):
    followers = p.get("followersCount") or 0
    bio = " ".join(filter(None, [p.get("biography"), p.get("fullName"),
                                 p.get("externalUrl"), p.get("businessCategoryName")]))
    posts = p.get("latestPosts") or []
    captions = [(x.get("caption") or "") for x in posts]
    all_text = bio + " " + " ".join(captions)

    interactions = [(x.get("likesCount") or 0) + (x.get("commentsCount") or 0) for x in posts]
    interactions = [i for i in interactions if i >= 0]
    engagement = (sum(interactions) / len(interactions) / followers * 100) if followers and interactions else 0

    publis = sum(1 for c in captions if PUBLI.search(c))
    coupon_posts = sum(1 for c in captions if COUPON_CAPTION.search(c))
    affiliate_bio = bool(AFFILIATE_BIO.search(bio))
    sp = bool(SP_REGION.search(all_text))
    niche_hits = len(set(m.lower() for m in NICHE.findall(all_text)))
    mature = len(set(m.lower() for m in MATURE_AUDIENCE.findall(all_text)))
    brands = sorted(set(m.lower() for m in PREMIUM_BRANDS.findall(all_text)))

    score = 0.0
    # Engajamento: alvo >= 1,5% (macro) / >= 2,5% (mid)
    target = 1.5 if followers >= 500_000 else 2.5
    score += min(engagement / target, 2) * 25
    # Hábito de afiliado / venda
    score += 20 if affiliate_bio else 0
    score += min(coupon_posts, 4) * 5
    # Publis: 1-6 em ~12 posts é saudável; acima disso, saturado
    score += 10 if 1 <= publis <= 6 else (3 if publis > 6 else 0)
    # Região e nicho
    score += 15 if sp else 0
    score += min(niche_hits, 5) * 3
    score += min(len(brands), 3) * 5
    score += min(mature, 3) * 6
    # Contas gigantes tendem a público jovem/massa: penaliza engajamento baixo
    if followers > 1_000_000 and engagement < 1:
        score -= 15
    local = bool(ATIBAIA_REGION.search(all_text))
    if micro:
        # Micro: engajamento esperado maior e região de Atibaia pesa muito
        score += 25 if local else 0
        score -= 10 if engagement < 2 else 0

    return {
        "username": p.get("username"),
        "url": f"https://instagram.com/{p.get('username')}",
        "nome": p.get("fullName"),
        "seguidores": followers,
        "engajamento_%": round(engagement, 2),
        "afiliado_bio": affiliate_bio,
        "posts_com_cupom": coupon_posts,
        "publis_ultimos_posts": publis,
        "regiao_sp": sp,
        "regiao_atibaia": local,
        "nichos": niche_hits,
        "sinais_publico_30_55": mature,
        "marcas_premium": ", ".join(brands),
        "verificado": p.get("verified"),
        "categoria": p.get("businessCategoryName"),
        "link_bio": p.get("externalUrl"),
        "bio": (p.get("biography") or "").replace("\n", " "),
        "score": round(score, 1),
    }


def cmd_rank(paths, excluded=frozenset(), micro=False, **_):
    lo, hi = (MICRO_MIN, MICRO_MAX) if micro else (MIN_FOLLOWERS, MAX_FOLLOWERS)
    rows = []
    for path in paths:
        for p in load(path):
            followers = p.get("followersCount") or 0
            if (p.get("username") or "").lower() in excluded:
                continue
            if lo <= followers <= hi and not p.get("private"):
                rows.append(score_profile(p, micro))
    rows.sort(key=lambda r: r["score"], reverse=True)
    if not rows:
        sys.exit("Nenhum perfil dentro da faixa de seguidores.")
    w = csv.DictWriter(sys.stdout, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)


if __name__ == "__main__":
    args = sys.argv[2:]
    micro = "--micro" in args
    local = "--local" in args
    excl_path = None
    if "--excluir" in args:
        i = args.index("--excluir")
        excl_path = args[i + 1]
        del args[i:i + 2]
    files = [a for a in args if a not in ("--micro", "--local")]
    if sys.argv[1:2] not in (["usernames"], ["rank"]) or not files:
        sys.exit(__doc__)
    fn = {"usernames": cmd_usernames, "rank": cmd_rank}[sys.argv[1]]
    fn(files, excluded=load_excluded(excl_path), micro=micro, local=local)
