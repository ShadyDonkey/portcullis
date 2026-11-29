FROM --platform=$BUILDPLATFORM busybox:stable AS base
RUN mkdir -p /app/data

FROM gcr.io/distroless/static:nonroot
ARG TARGETPLATFORM
LABEL org.opencontainers.image.source="https://github.com/ShadyDonkey/portcullis" \
      org.opencontainers.image.description="The iron gate between your bot's business logic and the Discord gateway" \
      org.opencontainers.image.licenses="AGPL-3.0"

COPY --from=base --chown=65532:65532 /app/data /app/data
COPY $TARGETPLATFORM/portcullis /usr/local/bin/portcullis

WORKDIR /app
VOLUME /app/data
USER 65532:65532

ENTRYPOINT ["/usr/local/bin/portcullis"]
