PDF forms carried over from the GoDaddy site.

`scripts/fetch-assets.sh` downloads them here automatically:

  new-patient-registration.pdf          -> /new-patient-registration
  dmv-report-of-vision-examination.pdf  -> /dmv-form
  contact-lens-policy.pdf               -> /contact-lenses
  refraction-policy.pdf                 -> /refraction-policy

Source URLs are recorded in data/assets.yaml. Commit these files - once the
GoDaddy site is switched off the originals are gone.

Still linked off-site rather than hosted here:
  Medical Release form -> https://pdf.ac/bwk3i   (on /office-policies)
  New patient online submission -> https://tinyurl.com/epoteb
