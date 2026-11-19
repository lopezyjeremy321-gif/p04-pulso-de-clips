#!/bin/bash
for c in "mobile light" "mobile dark" "desktop light" "desktop dark"; do scripts/lh-run.sh $c; done
echo FIN
