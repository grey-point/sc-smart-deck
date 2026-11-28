# SC Smart Deck Button Studio

Open the hosted Studio in a current browser, design buttons, click **Generate plugin**, and download the installer. No local Python, server, repository checkout, or manual transfer required for users.

## Build (maintainers only)

`python button-studio/src/build.py` produces the self-contained `button-studio/release/index.html`. The build verifies the original installer and prepares the same runtime hooks as the validated Python bridge. The browser packages the prepared runtime and Studio artwork using the existing ZIP writer. No external network calls are needed during generation. The reference Python bridge remains for independent validation and recovery, not as a user prerequisite.

## Saved designs

Designs remain in browser-local storage under the existing project key. Moving to a new hosted origin may require importing an existing project backup once. Keep the permanent URL stable. No user projects are uploaded.

## Hosting and installation

Hosting must preserve access controls for the private repository's original graphics, font and embedded runtime/profile artifacts. Do not publish them to an unprotected public URL. Generation downloads a package only; it does not install it or modify your current Auto Pages profile. Current hardware/LIVE testing is still required.
