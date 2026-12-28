#!/bin/bash
# records every song of the hour, three at a time: record.sh  (log in out/record.log)
cd "$(dirname "$0")"
export BAND_TMP=$PWD/tmp OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
mkdir -p out tmp
: > out/record.log
ls ${2:-songs/[01][0-9]_*.py} | awk '{n=substr($1,7,2)+0; print $1, n}' | xargs -P${1:-3} -L1 bash -c 'python3 hour.py song "$0" "$1" >> out/record.log 2>&1 || echo "FAILED $0" >> out/record.log'
echo "all recorded" >> out/record.log
