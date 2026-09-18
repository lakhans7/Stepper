#!/usr/bin/env ruby
# frozen_string_literal: true

# scripts/ios/add_widget_extension.rb
#
# Programmatically wires the StepperWidgetExtension WidgetKit target into
# ios/Stepper.xcodeproj using the `xcodeproj` gem, so nobody has to click
# through Xcode's "New Target" wizard by hand.
#
# What it does:
#   1. Adds a new target "StepperWidgetExtension"
#      (product type com.apple.product-type.app-extension,
#       bundle id com.stepper.app.StepperWidgetExtension,
#       iOS deployment target 16.0).
#   2. Adds every file under ios/StepperWidget/ as a source/resource of that
#      new target.
#   3. Sets CODE_SIGN_ENTITLEMENTS for both the "Stepper" and
#      "StepperWidgetExtension" targets to their respective .entitlements
#      files.
#   4. Embeds the new target into the main "Stepper" target via an
#      "Embed App Extensions" copy-files build phase + target dependency.
#   5. Adds ios/StepperHealthKit/ source files to the main "Stepper" target
#      (not the widget target).
#   6. Saves the project.
#
# Usage (run from anywhere, paths are resolved relative to this file):
#   gem install xcodeproj    # if not already installed
#   ruby scripts/ios/add_widget_extension.rb
#
# Idempotent: re-running this script after it has already run is safe — it
# looks for existing targets/file references/build phases before creating
# new ones, so it won't duplicate anything.
#
# Requires a real Mac with Xcode + the `xcodeproj` gem to be meaningful;
# `xcodeproj` itself is pure Ruby and will run standalone (e.g. in CI or on
# a machine without Xcode) to validate that the project file parses and the
# script's logic executes without raising, but the resulting project still
# needs Xcode to build.

require 'xcodeproj'

# ---------------------------------------------------------------------------
# Paths & constants
# ---------------------------------------------------------------------------

IOS_DIR = File.expand_path('../../ios', __dir__)
PROJECT_PATH = File.join(IOS_DIR, 'Stepper.xcodeproj')
WIDGET_SRC_DIR = File.join(IOS_DIR, 'StepperWidget')
HEALTHKIT_SRC_DIR = File.join(IOS_DIR, 'StepperHealthKit')

MAIN_TARGET_NAME = 'Stepper'
WIDGET_TARGET_NAME = 'StepperWidgetExtension'
WIDGET_BUNDLE_ID = 'com.stepper.app.StepperWidgetExtension'
APP_GROUP_ID = 'group.com.stepper.app.shared'
WIDGET_DEPLOYMENT_TARGET = '16.0'

MAIN_ENTITLEMENTS_RELATIVE = 'Stepper/Stepper.entitlements'
WIDGET_ENTITLEMENTS_RELATIVE = 'StepperWidget/StepperWidget.entitlements'
WIDGET_INFOPLIST_RELATIVE = 'StepperWidget/Info.plist'
MAIN_BRIDGING_HEADER_RELATIVE = 'Stepper/Stepper-Bridging-Header.h'

# Files that live in ios/StepperWidget/ alongside the sources but are NOT
# themselves build inputs to add to the Sources/Resources build phases.
WIDGET_NON_SOURCE_BASENAMES = [
  'Info.plist',
  'StepperWidget.entitlements',
  'README.md',
].freeze

unless File.exist?(PROJECT_PATH)
  abort "Could not find #{PROJECT_PATH}. Run this script from within the Stepper repo."
end

puts "Opening #{PROJECT_PATH} ..."
project = Xcodeproj::Project.open(PROJECT_PATH)

main_target = project.targets.find { |t| t.name == MAIN_TARGET_NAME }
abort "Could not find main target '#{MAIN_TARGET_NAME}' in the project." unless main_target

main_default_config = main_target.build_configurations.first
marketing_version = main_default_config.build_settings['MARKETING_VERSION'] || '1.0'
current_project_version = main_default_config.build_settings['CURRENT_PROJECT_VERSION'] || '1'

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

# Finds an existing top-level group by display name, or creates one rooted
# at `path` (relative to the project's SRCROOT, i.e. ios/).
def find_or_create_group(project, name, path)
  existing = project.main_group.children.find do |child|
    child.respond_to?(:display_name) && child.display_name == name
  end
  return existing if existing

  project.main_group.new_group(name, path)
end

# Adds every file directly inside `dir` to `group` (as file references) and
# returns { source_files: [...], other_files: [...] }, split by whether the
# basename is in `non_source_basenames`. Skips files already referenced in
# the group so re-running the script doesn't create duplicate refs.
def add_files_to_group(project, group, dir, non_source_basenames)
  source_files = []
  other_files = []

  Dir.glob(File.join(dir, '*')).sort.each do |path|
    next unless File.file?(path)

    basename = File.basename(path)
    existing_ref = group.files.find { |f| f.path == basename }
    file_ref = existing_ref || group.new_reference(basename)

    if non_source_basenames.include?(basename)
      other_files << file_ref
    else
      source_files << file_ref
    end
  end

  { source_files: source_files, other_files: other_files }
end

# Adds `file_ref` to `target`'s Sources build phase unless it (or a file
# with the same path) is already present.
def add_to_sources_phase(target, file_ref)
  phase = target.source_build_phase
  already_present = phase.files.any? { |bf| bf.file_ref == file_ref }
  phase.add_file_reference(file_ref) unless already_present
end

# ---------------------------------------------------------------------------
# 1. Create (or reuse) the StepperWidgetExtension target
# ---------------------------------------------------------------------------

widget_target = project.targets.find { |t| t.name == WIDGET_TARGET_NAME }

if widget_target
  puts "Target '#{WIDGET_TARGET_NAME}' already exists — reusing it."
else
  puts "Creating target '#{WIDGET_TARGET_NAME}' ..."
  widget_target = project.new_target(
    :app_extension,
    WIDGET_TARGET_NAME,
    :ios,
    WIDGET_DEPLOYMENT_TARGET,
    project.main_group,
    :swift
  )
end

# `new_target` doesn't consistently file the new product reference under
# the project's "Products" group (it can leave it as a stray top-level
# child of the main group instead). That's harmless for building — the
# embed phase below references it by UUID either way — but it looks wrong
# in Xcode's project navigator, so tidy it up to match what Xcode itself
# would generate.
products_group = project.main_group.children.find { |c| c.display_name == 'Products' }
if products_group && widget_target.product_reference.parent != products_group
  widget_target.product_reference.move(products_group)
end

widget_target.build_configurations.each do |config|
  settings = config.build_settings
  settings['PRODUCT_BUNDLE_IDENTIFIER'] = WIDGET_BUNDLE_ID
  settings['PRODUCT_NAME'] = '$(TARGET_NAME)'
  settings['IPHONEOS_DEPLOYMENT_TARGET'] = WIDGET_DEPLOYMENT_TARGET
  settings['SWIFT_VERSION'] = '5.0'
  settings['TARGETED_DEVICE_FAMILY'] = '1,2'
  settings['INFOPLIST_FILE'] = WIDGET_INFOPLIST_RELATIVE
  settings['GENERATE_INFOPLIST_FILE'] = 'NO'
  settings['CODE_SIGN_ENTITLEMENTS'] = WIDGET_ENTITLEMENTS_RELATIVE
  settings['MARKETING_VERSION'] = marketing_version
  settings['CURRENT_PROJECT_VERSION'] = current_project_version
  settings['SKIP_INSTALL'] = 'YES'
  settings['LD_RUNPATH_SEARCH_PATHS'] = [
    '$(inherited)',
    '@executable_path/Frameworks',
    '@executable_path/../../Frameworks',
  ]
  # Widget extensions ship no app icon of their own on modern iOS (the
  # containing app's icon is used), so no ASSETCATALOG settings are needed.
end

# ---------------------------------------------------------------------------
# 2. Add ios/StepperWidget/ files to the widget target
# ---------------------------------------------------------------------------

widget_group = find_or_create_group(project, 'StepperWidget', 'StepperWidget')
widget_files = add_files_to_group(project, widget_group, WIDGET_SRC_DIR, WIDGET_NON_SOURCE_BASENAMES)

widget_files[:source_files].each do |file_ref|
  next unless file_ref.path.end_with?('.swift')

  add_to_sources_phase(widget_target, file_ref)
end

# Info.plist / entitlements / README are referenced in the project navigator
# for convenience but are NOT added to any build phase — Info.plist and the
# entitlements file are consumed via build settings (INFOPLIST_FILE /
# CODE_SIGN_ENTITLEMENTS above), not by being compiled or copied as
# resources, and README.md isn't a build input at all.

puts "Added #{widget_files[:source_files].size} source file(s) to '#{WIDGET_TARGET_NAME}'."

# ---------------------------------------------------------------------------
# 3. Add ios/StepperHealthKit/ files to the main Stepper target
# ---------------------------------------------------------------------------

healthkit_group = find_or_create_group(project, 'StepperHealthKit', 'StepperHealthKit')
healthkit_files = add_files_to_group(project, healthkit_group, HEALTHKIT_SRC_DIR, [])

healthkit_files[:source_files].each do |file_ref|
  next unless file_ref.path.end_with?('.swift', '.m', '.mm')

  add_to_sources_phase(main_target, file_ref)
end

puts "Added #{healthkit_files[:source_files].size} source file(s) to '#{MAIN_TARGET_NAME}'."

# ---------------------------------------------------------------------------
# 4. CODE_SIGN_ENTITLEMENTS for the main target
# ---------------------------------------------------------------------------

main_target.build_configurations.each do |config|
  config.build_settings['CODE_SIGN_ENTITLEMENTS'] = MAIN_ENTITLEMENTS_RELATIVE
  # StepperHealthKit/StepperWidgetBridge.swift (added to this target above)
  # uses RCTPromiseResolveBlock/RCTPromiseRejectBlock, which it only sees
  # via this bridging header — the RN pod isn't set up as a modular,
  # `import React`-able framework by default, so without this setting the
  # Swift file fails to compile with "cannot find type 'RCTPromiseResolveBlock'
  # in scope".
  config.build_settings['SWIFT_OBJC_BRIDGING_HEADER'] = MAIN_BRIDGING_HEADER_RELATIVE
  config.build_settings['SWIFT_VERSION'] ||= '5.0'
end

puts "Set CODE_SIGN_ENTITLEMENTS on '#{MAIN_TARGET_NAME}' -> #{MAIN_ENTITLEMENTS_RELATIVE}"
puts "Set SWIFT_OBJC_BRIDGING_HEADER on '#{MAIN_TARGET_NAME}' -> #{MAIN_BRIDGING_HEADER_RELATIVE}"
puts "Set CODE_SIGN_ENTITLEMENTS on '#{WIDGET_TARGET_NAME}' -> #{WIDGET_ENTITLEMENTS_RELATIVE}"

# ---------------------------------------------------------------------------
# 5. Embed the widget extension in the main app
# ---------------------------------------------------------------------------

# 5a. Target dependency: Stepper depends on StepperWidgetExtension so it
#     always builds first.
has_dependency = main_target.dependencies.any? { |dep| dep.target == widget_target }
unless has_dependency
  main_target.add_dependency(widget_target)
  puts "Added target dependency: '#{MAIN_TARGET_NAME}' -> '#{WIDGET_TARGET_NAME}'."
else
  puts "Target dependency '#{MAIN_TARGET_NAME}' -> '#{WIDGET_TARGET_NAME}' already present."
end

# 5b. "Embed App Extensions" copy-files build phase, pointed at the widget
#     extension's .appex product, with dstSubfolderSpec 13 (PlugIns) as
#     Xcode's own "New Target" wizard would generate.
embed_phase = main_target.copy_files_build_phases.find { |phase| phase.name == 'Embed App Extensions' }

unless embed_phase
  embed_phase = main_target.new_copy_files_build_phase('Embed App Extensions')
  embed_phase.symbol_dst_subfolder_spec = :plug_ins
  puts "Created 'Embed App Extensions' build phase on '#{MAIN_TARGET_NAME}'."
end

widget_product_ref = widget_target.product_reference
already_embedded = embed_phase.files.any? { |bf| bf.file_ref == widget_product_ref }

unless already_embedded
  embed_build_file = embed_phase.add_file_reference(widget_product_ref)
  # RemoveHeadersOnCopy mirrors what Xcode sets for embedded app extensions
  # so no stray headers get bundled into the .app.
  embed_build_file.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
  puts "Embedded '#{WIDGET_TARGET_NAME}.appex' into '#{MAIN_TARGET_NAME}'."
else
  puts "'#{WIDGET_TARGET_NAME}.appex' already embedded in '#{MAIN_TARGET_NAME}'."
end

# ---------------------------------------------------------------------------
# 6. Save
# ---------------------------------------------------------------------------

project.save
puts "Saved #{PROJECT_PATH}."
puts 'Done. Open the project in Xcode and, for BOTH the Stepper and'
puts "StepperWidgetExtension targets, enable the HealthKit (Stepper only)"
puts "and App Groups (#{APP_GROUP_ID}, both targets) capabilities under"
puts 'Signing & Capabilities — capabilities/provisioning cannot be created'
puts 'via this script since they require an Apple Developer account.'
