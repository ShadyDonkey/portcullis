FROM --platform=$BUILDPLATFORM busybox:stable AS base
RUN mkdir -p /data

FROM gcr.io/distroless/static:nonroot
ARG TARGETPLATFORM
LABEL org.opencontainers.image.source="https://github.com/ShadyDonkey/portcullis" \
      org.opencontainers.image.description="The iron gate between your bot's business logic and the Discord gateway" \
      org.opencontainers.image.licenses="AGPL-3.0"

COPY --from=base --chown=65532:65532 /data /data
COPY $TARGETPLATFORM/portcullis /usr/local/bin/portcullis

WORKDIR /data
VOLUME /data
USER 65532:65532

ENTRYPOINT ["/usr/local/bin/portcullis"]
