#!/usr/bin/env ruby
# Design lives in one place: the :root tokens and rules in assets/css/site.css.
# Fails when a post, page, layout, icon or script carries its own styling, because
# that spot would be left behind by the next design change.
# The recovery page (its own look on purpose) and print rules are skipped.

Encoding.default_external = Encoding::UTF_8
ROOT = File.expand_path("..", __dir__)
COLOR = /#(?:\h{8}|\h{6}|\h{3,4})\b|\b(?:rgb|hsl)a?\(/i
CSS = "assets/css/site.css"
FAVICON = "assets/images/favicon.svg"
errors = []

# Blank out matches but keep newlines, so reported line numbers stay right.
def blank(text, pattern)
  text.gsub(pattern) { |m| m.gsub(/[^\n]/, " ") }
end

def scan(text, pattern)
  text.each_line.with_index(1) { |line, n| line.scan(pattern) { yield n, Regexp.last_match[0] } }
end

Dir.chdir(ROOT) do
  # 1. Posts and pages: content only.
  content = Dir.glob("{_posts,_drafts}/**/*.{md,markdown,html}") +
            Dir.glob("**/*.{md,markdown,html}").reject { |p| p =~ %r{\A(_|scripts/|vendor/|node_modules/|assets/|recovery/)} }
  content -= %w[README.md CLAUDE.md RECOVERY_EDITING.md PUBLISHING.md]
  content.uniq.sort.each do |path|
    text = File.read(path)
    text = blank(text, /^(```|~~~).*?^\1/m) # code samples may show anything
    text = blank(text, /`[^`\n]+`/)
    scan(text, /<style\b|<font\b|<link\b[^>]*stylesheet|<[^>]*\s(?:style|bgcolor|color)\s*=|\{:[^}]*\bstyle\s*=/i) do |n, m|
      errors << "#{path}:#{n}: styling inside content (#{m.strip[0, 60]}). Move it to #{CSS}."
    end
  end

  # 2. Layouts, includes and scripts: colors come from the tokens.
  shared = Dir.glob("{_layouts,_includes/site}/*") + Dir.glob("assets/js/*.js")
  shared.sort.each do |path|
    scan(File.read(path), COLOR) { |n, m| errors << "#{path}:#{n}: fixed color #{m}. Use a token from #{CSS}." }
  end

  # 3. The stylesheet: colors only inside the first :root block, or after the print rules start.
  css = File.read(CSS)
  tokens = css[/^:root \{.*?^\}/m] or abort "#{CSS}: no :root block found"
  screen = blank(css.sub(/^@media print \{.*?^\}/m) { |m| m.gsub(/[^\n]/, " ") }, %r{/\*.*?\*/}m)
  screen = screen.sub(tokens) { |m| m.gsub(/[^\n]/, " ") }
  scan(screen, COLOR) { |n, m| errors << "#{CSS}:#{n}: fixed color #{m}. Use a token from :root." }

  # 4. The favicon can't read the tokens, so its colors must be updated by hand.
  known = tokens.scan(COLOR).map(&:upcase)
  (File.read(FAVICON).scan(COLOR).map(&:upcase).uniq - known).each do |c|
    errors << "#{FAVICON}: #{c} is not a current theme color. Recolor the icon, and the link-preview image too."
  end
end

if errors.empty?
  puts "All styling comes from the shared stylesheet."
else
  warn "These spots would not follow a site-wide design change:"
  errors.each { |e| warn "- #{e}" }
  exit 1
end
