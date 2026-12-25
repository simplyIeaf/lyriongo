#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
abi="${1:-arm64-v8a}"
source="${2:-$root/slimserver}"
vendor="${3:-$root/slimserver-vendor}"
assets="$root/app/src/main/assets"
jni="$root/app/src/main/jniLibs/$abi"

dockerfile=Dockerfile
debian=trixie
perl=5.40
case "$abi" in
    arm64-v8a) platform=linux/arm64; cpu=aarch64; bins=(aarch64-linux); termux=aarch64 ;;
    armeabi-v7a) platform=linux/arm/v7; cpu=arm; bins=(armhf-linux arm-linux); termux=arm ;;
    x86_64) platform=linux/amd64; cpu=x86_64; bins=(x86_64-linux); termux=x86_64 ;;
    x86) platform=linux/386; cpu=i386; bins=(i386-linux); termux=i686; dockerfile=Dockerfile.x86; debian=bookworm; perl=5.36 ;;
    *) echo "unknown ABI: $abi" >&2; exit 1 ;;
esac

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

rm -rf "$jni"
mkdir -p "$work/lyrion" "$work/debs" "$jni" "$assets"

tar -C "$source" \
    --exclude=.git --exclude=.github --exclude=./t --exclude='./Changelog*' --exclude='./Firmware/*.bin' \
    -cf - . | tar -C "$work/lyrion" -xf -

find "$work/lyrion/CPAN/arch" -mindepth 1 -maxdepth 1 ! -name "$perl" -exec rm -rf {} +
find "$work/lyrion/CPAN/arch/$perl" -mindepth 1 -maxdepth 1 -type d -name '*-linux-*' ! -name "$cpu-*" -exec rm -rf {} +
keep=()
for bin in "${bins[@]}"; do
    keep+=(! -name "$bin")
done
find "$work/lyrion/Bin" -mindepth 1 -maxdepth 1 -type d "${keep[@]}" -exec rm -rf {} +

extra=()
if [ "$abi" = x86 ]; then
    extra=(--build-context "vendor=$vendor")
fi
docker build --platform "$platform" --build-arg "DEBIAN=$debian" "${extra[@]}" \
    -t lyrion-runtime -f "$root/runtime/$dockerfile" "$work/lyrion"

docker run -d --name lyrion-test --platform "$platform" --user 1000:1000 -w /opt/lyrion lyrion-runtime \
    perl slimserver.pl --prefsdir /tmp/prefs --cachedir /tmp/cache --logdir /tmp/logs --httpport 9000 --norestart
ready=0
for _ in $(seq 1 150); do
    if docker exec lyrion-test perl -MIO::Socket::INET -e 'exit !IO::Socket::INET->new("127.0.0.1:9000")'; then
        ready=1
        break
    fi
    sleep 2
done
docker logs lyrion-test 2>&1 | tail -n 40
docker rm -f lyrion-test
[ "$ready" = 1 ]
docker run --rm --platform "$platform" lyrion-runtime sh -c \
    "lame --version && /opt/lyrion/Bin/${bins[0]}/flac --version && /opt/lyrion/Bin/${bins[0]}/sox --version"

docker create --name lyrion-export --platform "$platform" lyrion-runtime true
docker export lyrion-export | gzip -9 > "$assets/rootfs-$abi.bin"
docker rm lyrion-export
echo "$abi-$(git -C "$source" rev-parse --short HEAD)-$(date +%s)" > "$assets/rootfs-$abi.version"

repo=https://packages.termux.dev/apt/termux-main
curl -fsSL "$repo/dists/stable/main/binary-$termux/Packages" -o "$work/Packages"

declare -A seen
queue=(proot)
while [ "${#queue[@]}" -gt 0 ]; do
    name="${queue[0]}"
    queue=("${queue[@]:1}")
    [ -n "${seen[$name]:-}" ] && continue
    seen[$name]=1
    stanza="$(awk -v RS= -v name="$name" '$0 ~ "(^|\n)Package: " name "\n"' "$work/Packages")"
    file="$(sed -n 's/^Filename: //p' <<< "$stanza" | head -n 1)"
    hash="$(sed -n 's/^SHA256: //p' <<< "$stanza" | head -n 1)"
    curl -fsSL "$repo/$file" -o "$work/debs/$name.deb"
    echo "$hash  $work/debs/$name.deb" | sha256sum -c -
    dpkg-deb -x "$work/debs/$name.deb" "$work/termux"
    for dep in $(sed -n 's/^Depends: //p' <<< "$stanza" | tr ',' '\n' | awk '{print $1}'); do
        queue+=("$dep")
    done
done

usr="$work/termux/data/data/com.termux/files/usr"
cp "$usr/bin/proot" "$jni/libproot.so"
cp "$usr/libexec/proot/loader" "$jni/libproot_loader.so"
for lib in "$usr"/lib/*.so*; do
    [ -e "$lib" ] || continue
    base="$(basename "$lib")"
    cp -L "$lib" "$jni/${base%%.so*}.so"
done
test -f "$jni/libtalloc.so"
