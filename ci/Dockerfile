# The suite's CI image (2.8.2): the operating system, Node.js and
# Chromium with the system libraries it needs, the same in every run.
# Built a second time with every browser, for the browser matrix (2.8.7).
# The packages are not in it: each run installs them with npm ci, from
# package-lock.json

# Node.js 24.23.0 on Debian 13 (trixie), pinned by its digest. A tag
# can be moved to another image; a digest names one image for good.
# The \ at the end of a line continues it on the next one
FROM node:24.23.0-trixie-slim@sha256:\
83079001d4ca6bf276035aa1c7b819b9542fc87a858a4fdc52ccc014bbf92143

# Where Playwright keeps its browsers. A job in a container gets a home
# folder of its own, so the default under ~/.cache would not be found
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

# Git: actions/checkout needs it, and so does the burn-in's
# --only-changed, which compares against the history. ca-certificates:
# the certificates git needs to trust github.com. A slim image holds
# only what you put in it
RUN apt-get update \
  && apt-get install --yes --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# The job's folder belongs to the runner's user, and the job runs as
# root, so git would refuse it as "dubious ownership". This line tells
# git to trust every folder in this image
RUN git config --system --add safe.directory '*'

# The browsers to put in the image. Every job but one needs Chromium
# alone. The browser matrix gets its own image, built with
# --build-arg BROWSERS="chromium firefox webkit" (2.8.7)
ARG BROWSERS=chromium

# The browsers for the Playwright version in package-lock.json, with
# their system libraries. The lock file names the version, so an upgrade
# changes one file, and the image is built again from it
WORKDIR /tmp/suite
COPY package.json package-lock.json ./
RUN npm ci \
  && npx playwright install --with-deps $BROWSERS \
  && rm -rf /tmp/suite /root/.npm /var/lib/apt/lists/*
WORKDIR /
