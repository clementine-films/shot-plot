#!/bin/sh
# Builds ../scan-read.js from scan-read.mjs. Copy scan-read.mjs beside a node_modules made with
#   npm i three@0.188 meshoptimizer esbuild
# and run this there with OUT=<path of scan-read.js>. three's own files are only used for their USD and zip parsers.
npx esbuild scan-read.mjs --bundle --minify --format=iife --target=safari15 --legal-comments=eof --outfile="${OUT:-../scan-read.js}"
