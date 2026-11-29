# Build and check environment for brain-trio. Run it through scripts/container.sh.
# Emulator and device tests stay on the host.
# Update the versions together, then rerun `scripts/container.sh npm run check`
# and `scripts/container.sh scripts/build-apk.sh`.
FROM eclipse-temurin:17.0.20.1_1-jdk-jammy@sha256:73ed442231ec66cfe48cae0b263ce619a75ab96d162ab325f38fc0a269ee3aab

ARG NODE_VERSION=22.20.0
ARG NODE_SHA256=00bbd05e306ea68b6e13e17360d0e2f680b493ef95f2fea1c4296ff7437530bc
ARG CMDLINE_TOOLS_ZIP=commandlinetools-linux-13114758_latest.zip
ARG CMDLINE_TOOLS_SHA256=7ec965280a073311c339e571cd5de778b9975026cfcbe79f2b1cdcb1e15317ee

RUN apt-get update \
 && apt-get install -y --no-install-recommends unzip curl xz-utils git \
 && rm -rf /var/lib/apt/lists/*

RUN curl -fsSL -o /tmp/node.tar.xz "https://nodejs.org/dist/v$NODE_VERSION/node-v$NODE_VERSION-linux-x64.tar.xz" \
 && echo "$NODE_SHA256  /tmp/node.tar.xz" | sha256sum -c - \
 && tar -xJf /tmp/node.tar.xz -C /usr/local --strip-components=1 \
 && rm /tmp/node.tar.xz

ENV ANDROID_HOME=/opt/android-sdk
RUN mkdir -p "$ANDROID_HOME/cmdline-tools" \
 && curl -fsSL -o /tmp/tools.zip "https://dl.google.com/android/repository/$CMDLINE_TOOLS_ZIP" \
 && echo "$CMDLINE_TOOLS_SHA256  /tmp/tools.zip" | sha256sum -c - \
 && unzip -q /tmp/tools.zip -d "$ANDROID_HOME/cmdline-tools" \
 && mv "$ANDROID_HOME/cmdline-tools/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest" \
 && rm /tmp/tools.zip
ENV PATH=$ANDROID_HOME/cmdline-tools/latest/bin:$PATH

# The versions React Native 0.88 asks for (node_modules/react-native/gradle/libs.versions.toml).
# Expo modules also ask for build-tools 36.0.0.
# The SDK is read-only for the build user, so a missing package fails the build
# instead of being downloaded into a throwaway container on every run.
RUN yes | sdkmanager --licenses >/dev/null \
 && sdkmanager "platforms;android-37.0" "build-tools;37.0.0" "build-tools;36.0.0" "ndk;27.1.12297006" "cmake;3.22.1" >/dev/null

# The build runs as the host user, so generated files stay theirs. That UID has
# no passwd entry, so HOME and the caches live in the cache volume.
ENV GRADLE_USER_HOME=/cache/gradle \
    HOME=/cache/home \
    npm_config_cache=/cache/npm \
    JAVA_TOOL_OPTIONS=-Duser.home=/cache/home
WORKDIR /work
