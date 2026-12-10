# Creates the GitHub Issues of the project. Run from the repo folder (C:\dev\curio) after:  gh auth login
# Finished work is created and closed at once (a closed Issue goes to the Done / Termine column of the board).

$done = @(
  "Project setup and repo structure",
  "Database schema and seed data",
  "Backend skeleton and Swagger UI",
  "Docker compose: db, backend, frontend",
  "Books API: search, filters, details",
  "Auth API and login / register pages",
  "Discover and Book details pages",
  "Unit tests: services, components, validators",
  "Library API and My Library page (shelves, rating, review, dates)",
  "Month folders for read books",
  "Settings page: profile, theme, account",
  "Book Board: quotes, Spotify, moodboard images, public / private",
  "Community page: public boards, likes, comments"
)
$todo = @(
  "Public profile page",
  "Collections: API and pages",
  "Reading challenges",
  "Swagger audit of every endpoint",
  "README: screenshots, architecture, sources",
  "Report (PDF) and slides",
  "Final clean-clone Docker test"
)

foreach ($t in $done) {
  $url = gh issue create --title $t --body "Finished and merged."
  $n = ($url -split '/')[-1]
  gh issue close $n --comment "Done and merged." | Out-Null
  Write-Host "done  #$n $t"
}
foreach ($t in $todo) {
  $url = gh issue create --title $t --body "To do."
  Write-Host "todo  $url"
}
