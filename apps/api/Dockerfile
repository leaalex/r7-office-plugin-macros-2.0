FROM golang:1.25-bookworm AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/api ./cmd/api

FROM gcr.io/distroless/static-debian12
COPY --from=build /out/api /api
COPY migrations /migrations
ENV ADDR=:8080
ENV MIGRATIONS_PATH=/migrations/001_init.sql
EXPOSE 8080
ENTRYPOINT ["/api"]
