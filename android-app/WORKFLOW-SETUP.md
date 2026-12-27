# Enable automated Android build (one-time)

The deploy token could push `android-app/` but GitHub returned 403 for
`.github/workflows/android.yml`: the fine-grained token needs the
**Workflows: Read and write** repository permission.

Fix: GitHub Settings -> Developer settings -> Personal access tokens ->
Fine-grained tokens -> Prerna website deploy -> Repository permissions ->
Workflows: Read and write -> Save. Then Prerna pushes the workflow and
GitHub Actions builds debug APK + release AAB automatically.
Alternatively upload `android.yml` manually to `.github/workflows/`.
