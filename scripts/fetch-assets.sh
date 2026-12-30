#!/usr/bin/env bash
# Download every image the original GoDaddy site used into static/images/.
# Run once after cloning:  ./scripts/fetch-assets.sh
set -euo pipefail

cd "$(dirname "$0")/.."
DEST="static/images"
FORMS="static/forms"
mkdir -p "$DEST" "$FORMS"

IP="https://img1.wsimg.com/isteam/ip/14ea8c33-9bfd-47a6-a7e5-6ca6c1f3b7f8"
ST="https://img1.wsimg.com/isteam/stock"
BLOB="https://img1.wsimg.com/blobby/go/14ea8c33-9bfd-47a6-a7e5-6ca6c1f3b7f8"

# local-name<TAB>url
ASSETS=$(cat <<EOF
logo.jpg	$IP/eyeartwork.jpg
hero-lake-merritt.jpg	$IP/140520_8320_Lake_Merritt_Bridge_Super-HD_Panor.jpg
dr-chew.jpg	$IP/Leils%20CHew%20Headshot%202026.jpg
dr-wang.jpg	$IP/MW%20Solo_2020.jpg
dr-pascal.jpg	$IP/SP%20Solo_2020.jpg
dr-loman.png	$IP/blob-d154940.png
gratitude-1.jpg	$IP/1.jpg
gratitude-2.jpg	$IP/2.jpg
gratitude-3.jpg	$IP/3.jpg
gratitude-4.jpg	$IP/4.jpg
schedule-appointment.jpg	$IP/schedueappt%202.JPG
office-oakland.jpg	$IP/80-Grand-Av-Front-3.png
office-lafayette.jpg	$IP/desco_plaza.jpg
myhillchart.jpg	$IP/MHC.png
botox.jpeg	$IP/botox.jpeg
latisse.jpg	$IP/Latisse__Page_Image_.jpg
glasses.jpg	$IP/Glasses.jpg
service-eye-exam.jpg	$ST/D1dPGbm
service-vision-correction.jpg	$ST/DxeZZ2w
service-glaucoma.jpg	$ST/kZrZnVy
service-contact-lenses.jpg	$ST/81800
service-botox.jpg	$ST/7734e333e2b6ff30165f8d07eceaed59cc8f86f5f2b0f163beb36c6fe849829e
service-optical.jpg	$ST/8021
contact-lens-eye.jpg	$ST/w65xrjq
surgical-services.jpg	$ST/86928
dr-lin.jpg	$ST/DN1p3la
EOF
)

# The PDF forms, served by GoDaddy's file store.
PDFS=$(cat <<EOF
new-patient-registration.pdf	$BLOB/New%20Updated%20Patient%20Info%20Packet%2005_2021.pdf
dmv-report-of-vision-examination.pdf	$BLOB/DMV%20dl62-1.pdf
contact-lens-policy.pdf	$BLOB/Contact%20Lens%20Policy%202024.pdf
refraction-policy.pdf	$BLOB/Refraction%20Policy%20%26%20Medicare%20Refraction%20(as%20of.pdf
EOF
)

fail=0

download_into () {
  local dir="$1" list="$2"
  while IFS=$'\t' read -r name url; do
    [ -z "${name:-}" ] && continue
    if [ -s "$dir/$name" ]; then
      echo "  = $name (already present)"
      continue
    fi
    printf '  > %s\n' "$name"
    if ! curl -fsSL --retry 3 --retry-delay 1 -o "$dir/$name" "$url"; then
      echo "    !! failed: $url" >&2
      rm -f "$dir/$name"
      fail=1
    fi
  done <<< "$list"
}

echo "Images -> $DEST"
download_into "$DEST" "$ASSETS"
echo
echo "PDF forms -> $FORMS"
download_into "$FORMS" "$PDFS"

if [ "$fail" -ne 0 ]; then
  echo
  echo "Some images could not be downloaded. If the GoDaddy site is already"
  echo "switched off, pull them from the site backup instead and drop them in"
  echo "$DEST using the names above." >&2
  exit 1
fi

echo
echo "Done. $(ls -1 "$DEST" | wc -l | tr -d ' ') files in $DEST, $(ls -1 "$FORMS" | grep -c '\.pdf$' | tr -d ' ') PDFs in $FORMS"
