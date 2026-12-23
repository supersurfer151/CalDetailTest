three.js 0.160.0 (MIT license, see LICENSE), hosted with the site instead of loading from a CDN.
Only the files the 3D garages use are here. Copied from the npm package three@0.160.0 (npm verified the
package checksum on download). SHA256SUMS lists each file's checksum; check with: shasum -a 256 -c SHA256SUMS
To upgrade: npm pack three@NEW, copy the same files to vendor/three@NEW/, update the import map version in
dev-tools/v2/build_garages.py and .github/deps/package.json, rebuild, and test the car and boat garages.
