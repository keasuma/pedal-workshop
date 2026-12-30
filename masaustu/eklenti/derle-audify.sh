#!/bin/sh
# RtAudio (ASIO, WASAPI, DirectSound) eklentisi; MSVC çalışma zamanı gerektirmez. Debian/Ubuntu: apt-get install g++-mingw-w64-x86-64 npm
set -e; cd "$(dirname "$0")/audify"; P=x86_64-w64-mingw32; D=$(mktemp -d); O=${1:-$(pwd)/../../native/audify.node}
(cd "$D" && npm pack --silent node-addon-api@8.9.2 node-api-headers@1.9.0 >/dev/null && for f in *.tgz; do mkdir "${f%.tgz}" && tar xzf "$f" -C "${f%.tgz}"; done)
H="$D/node-api-headers-1.9.0/package"; $P-dlltool -d "$H/def/node_api.def" -D node.exe -y "$D/libnode.a"
F="-O2 -std=gnu++20 -w -D__WINDOWS_ASIO__ -D__WINDOWS_WASAPI__ -D__WINDOWS_DS__ -DNAPI_CPP_EXCEPTIONS -DNDEBUG -Isrc -Irtaudio -Iasio -I$D/node-addon-api-8.9.2/package -I$H/include"
T=""; for f in src/*.cpp rtaudio/*.cpp asio/*.cpp; do $P-g++-posix $F -c "$f" -o "$D/$(basename "$f" .cpp).o" & T="$T $!"; done; for t in $T; do wait $t; done
$P-g++-posix -shared -static -s -o "$O" "$D"/*.o "$D/libnode.a" -ldsound -lksuser -lmfplat -lmfuuid -lwmcodecdspuuid -lwinmm -lole32 -luuid -ladvapi32
rm -r "$D"; ls -l "$O"; $P-objdump -p "$O" | grep 'DLL Name'
