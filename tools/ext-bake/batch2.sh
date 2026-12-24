#!/bin/bash
# usage: batch.sh id... ; bakes each into out/ (512 render → 256 cell), logs to logs/
mkdir -p logs out
for id in "$@"; do
  timeout 600 xvfb-run -a node /home/user/refbake/refbake.mjs --id $id --frames 48 --fps 20 --w 512 --h 512 --elev 58 --dist ${DIST:-18} --fov 40 --maxt ${MAXT:-2.4} --cell 256 ${EXTRA} --out ${OUTD:-/home/user/refbake/out} > logs/$id.log 2>&1
  echo "$id $(grep -a '^ok\|CROP' logs/$id.log | tr '\n' ' ' | cut -c1-160) $(grep -a -m1 -o 'Error[^(]\{0,100\}' logs/$id.log)"
done
