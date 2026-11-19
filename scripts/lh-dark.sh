#!/bin/bash
for i in 2 3; do scripts/lh-run.sh mobile dark; cp docs/lighthouse/mobile-dark.json docs/lighthouse/mobile-dark-run$i.json; done
echo FIN
