#!/bin/sh
# Debian/Ubuntu: apt-get install g++-mingw-w64-x86-64
cd "$(dirname "$0")" && x86_64-w64-mingw32-g++-posix -std=c++17 -O2 -Wall -Wno-misleading-indentation -Wno-parentheses -shared -static -s -o ../native/sesyolu.node sesyolu.cpp -lole32 -lavrt -luuid -lksguid && ls -l ../native/sesyolu.node
