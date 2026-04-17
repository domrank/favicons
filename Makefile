.PHONY: validate release release-sample sizes site site-preview preview

validate:
	npm run validate

release:
	npm run release

release-sample:
	npm run release-sample

sizes:
	npm run sizes

site:
	npm run site

site-preview:
	npm run site-preview

preview: release-sample
	npm run site-preview
