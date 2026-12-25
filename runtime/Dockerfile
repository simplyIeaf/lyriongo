ARG DEBIAN=trixie
FROM debian:${DEBIAN}-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends perl ca-certificates libio-socket-ssl-perl libnet-ssleay-perl zlib1g libstdc++6 lame tzdata \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/* /usr/share/doc /usr/share/man /usr/share/locale

COPY . /opt/lyrion
