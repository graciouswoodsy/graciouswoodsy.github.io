#!/usr/bin/env ruby
# Every page and post needs its own `title` and `description` front matter,
# so search engines and link previews use them instead of scraping body text.
# Redirect-only pages (meta refresh) and unpublished posts are skipped.

require "yaml"
require "date"

root = File.expand_path("..", __dir__)
skip_dirs = %w[_site _includes _layouts _data scripts vendor node_modules .git .github .bundle assets]
errors = []

Dir.chdir(root) do
  Dir.glob("**/*.{md,markdown,html}").sort.each do |path|
    next if skip_dirs.any? { |d| path == d || path.start_with?("#{d}/") }
    next if %w[README.md CLAUDE.md RECOVERY_EDITING.md].include?(path)

    text = File.read(path, encoding: "UTF-8")
    match = text.match(/\A---\s*\n(.*?)\n---\s*\n/m)
    next unless match # no front matter: Jekyll copies it as-is

    next if text.include?('http-equiv="refresh"') # redirect stub

    data = YAML.safe_load(match[1], permitted_classes: [Date, Time]) || {}
    next if data["published"] == false # unpublished drafts can wait for their summary
    %w[title description].each do |key|
      value = data[key]
      errors << "#{path}: missing #{key}" unless value.is_a?(String) && !value.strip.empty?
    end
  end
end

if errors.empty?
  puts "Page metadata is complete."
else
  warn "Pages need a title and description in front matter:"
  errors.each { |e| warn "- #{e}" }
  exit 1
end
