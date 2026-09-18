Gem::Specification.new do |s|
  s.name        = 'kconv'
  s.version     = '1.0.0'
  s.summary     = 'Local shim restoring `require "kconv"` for Ruby 3.4+, where it was removed from default gems.'
  s.authors     = ['Stepper']
  s.files       = ['lib/kconv.rb']
  s.require_paths = ['lib']
  s.add_dependency 'nkf'
end
