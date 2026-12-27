# Buildings came up. Did the staff?

An interactive editorial data story examining 20 years of rural public health infrastructure and staffing across India's states and union territories (2005 vs 2025).

## Data & sources

- **Statistical source**: *Health Dynamics of India (Infrastructure and Human Resources) 2024–25*, Ministry of Health & Family Welfare (MoHFW), Government of India (Comparative Statements 1–14, rural areas only). Pre-extracted CSV tables live in `data/appendix-a/`.
- **Map boundaries**: `in.json` (`https://simplemaps.com`), simplified to `src/data/india-states.json` (241 KB, 36 features) preserving all Lakshadweep islands, J&K/Ladakh boundaries, and clockwise D3 ring winding.

## Scripts & development

Install dependencies:

```bash
npm install
```

Regenerate JSON data from Appendix A CSVs and simplify the GeoJSON:

```bash
npm run build:data
npm run build:map
```

Verify all Appendix A column totals, all-India 2025 figures, like-for-like national benchmarks, and GeoJSON winding/integrity:

```bash
npm run test:data
```

Run local development server:

```bash
npm run dev
```

Build static production output (`dist/` with relative asset paths):

```bash
npm run build
npm run preview
```

## Deploying & configuring `SITE_URL`

1. The Open Graph tags in `index.html` (`og:url`, `og:image`, `twitter:image`) use the `SITE_URL` base (configured for `https://karticsinghpatel-wq.github.io/rural-health-atlas/`). Update those URLs in `index.html` and `LINKEDIN_POST.md` if you deploy under a different domain or path.
2. On GitHub, open **Settings → Pages → Source** and choose **GitHub Actions**; `.github/workflows/deploy.yml` runs `npm run test:data && npm run build` and deploys `dist/` on every push to `main`.
3. For manual static hosting (Cloudflare Pages, Netlify, Vercel, or S3), deploy the contents of `dist/`. All JS/CSS/data asset paths use `base: './'` so the site works cleanly from either root or subpath hosting. Note that `public/og-image.png` is copied directly into `dist/og-image.png` during `npm run build`.
