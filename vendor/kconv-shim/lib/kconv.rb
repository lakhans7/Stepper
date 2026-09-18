# Minimal reimplementation of Ruby's former stdlib `kconv`, removed from
# default gems in Ruby 3.4. Nothing in this project's actual dependency
# chain (CFPropertyList, via xcodeproj/CocoaPods) calls into `Kconv` — they
# only do a bare `require 'kconv'` left over from when it was a default
# gem — but this mirrors the historical API on top of `nkf` in case
# anything ever does.
require 'nkf'

module Kconv
  UNKNOWN = 0
  JIS     = 1
  EUC     = 2
  SJIS    = 3
  UTF8    = 4
  UTF16   = 5
  UTF32   = 6
  BINARY  = 7
  ASCII   = 8

  def self.kconv(str, out, inp = nil)
    flags = inp ? "-#{flag(out)}#{flag(inp, true)}" : "-#{flag(out)}"
    NKF.nkf(flags, str)
  end

  def self.tojis(str)  = NKF.nkf('-j', str)
  def self.toeuc(str)  = NKF.nkf('-e', str)
  def self.tosjis(str) = NKF.nkf('-s', str)
  def self.toutf8(str) = NKF.nkf('-w', str)
  def self.toutf16(str) = str.encode(Encoding::UTF_16)
  def self.toutf32(str) = str.encode(Encoding::UTF_32)
  def self.guess(str) = NKF.guess(str)

  def self.flag(code, input = false)
    case code
    when JIS then 'j'
    when EUC then 'e'
    when SJIS then 's'
    when UTF8 then 'w'
    else input ? 'a' : 'w'
    end
  end
  private_class_method :flag
end
