# Homes domain readiness — November 28, 2026
Founder reports purchase of 1age.homes. Domain ownership/DNS have not been independently verified. Preserve 1age.space's existing GitHub Pages custom domain and all current production scenes. No DNS change, domain assignment, repository creation, merge or deployment is authorized by this preparation.

## Standalone static export
Run from checkout: python3 scripts/package_homes.py /path/outside/checkout/homes-preview
The destination must not already exist. Copies only the explicit Homes assets, public pilot catalog, original branding and required vendored Three.js/shared controls including the Three.js license. Rewrites relative paths so the domain root can open the scene directly. No CNAME is generated. Does not export any private data, other apps, or backend credentials. Test via local HTTP server and check root scene, both joysticks, modal and provider links. Unit tests verify allowlisted assets and no overwrite; standalone browser review is still required.

## Recommended deployment after separate approval
Use a dedicated static repository/site (proposed 1AGEthe3rd/1age-homes-web; not created or confirmed available). GitHub Pages is a candidate for a nontransactional development preview, subject to Pages usage terms; commercial service/transactional production needs eligible hosting, such as an appropriately configured separate Railway service, after cost and compliance review. Do not change Space repository CNAME. Verify the domain at organization level with GitHub's generated TXT record; keep verification record. Set the custom domain on the dedicated site before changing DNS. Follow the actual host's DNS instructions in the registrar dashboard; preserve unrelated TXT/MX records, avoid wildcard DNS, and verify HTTPS before launch. No DNS edits yet.
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- https://kb.porkbun.com/article/64-how-to-connect-your-domain-to-github-pages

Build 002 browser CI failed finding the city control via an exact accessible label. Explicit label associations corrected; rerun validation. Full browser and screenshot review and domain connection approval remain required. Domain purchase is not authorization for paid hosting or activation of rental, identity, financial or delivery features.
