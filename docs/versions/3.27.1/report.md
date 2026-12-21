# Version diff 3.27.0 -> 3.27.1 (generated 2026-12-21T11:44:13)

## Client binaries (Senbei output)

- `GameAssembly.unpack.dll`: 141180928 -> 141180928 bytes, **CODE CHANGED**; PE timestamp 2026-12-09T03:01:32Z -> 2026-12-18T08:28:42Z
  - section `il2cpp`: changed, 1 pages, None bytes
  - section `.rdata`: changed, 870 pages, 2947075 bytes
  - section `.pdata`: changed, 1117 pages, 173563 bytes
  - section `_RDATA`: changed, 138 pages, 89421 bytes
  - section `.reloc`: changed, 1 pages, 1682 bytes
- `MadokaExedra.unpack.exe`: 1044480 -> 1044480 bytes, **code identical** (only data/resource/debug sections differ); PE timestamp 2025-09-26T11:16:27Z -> 2025-09-26T11:16:27Z
  - section `.rsrc`: changed, 56 pages, 178661 bytes
  - section `.reloc`: changed, 1 pages, 2316 bytes

### Reading
- One function of 423,159 differs: `HeaderItemStamina.SetStaminaInfo` 0xBD3FB0 (menu header): the old QP / LP countdown
  timer is now disposed before a new one starts. Battle code byte-identical; `.rdata` / `.pdata` changes are shifted unwind info.
- The 3.27.0 dump, decompile and RVAs stay valid for 3.27.1.

## global-metadata.dat
- v31, 33789 string literals; version literals ['2.1.1', '2.1.2', '2.23.136', '3.2.6', '3.2.8', '3.27.1']
- vs 3.27.0's global-metadata.dat: changed sections ['stringLiteralData']
- literals gone since the old dump: ['3.27.0']
- literals not in the old dump (1; Il2CppDumper omits unreferenced ones, so most of these are not new): ['3.27.1']

## Master data: `95581666` -> `HEAD`

### Balance changes
- none (no existing skill/passive row changed)
### Effect types used by new skill/passive rows (engine coverage)
- 0 types; not plainly covered: none
### Per-file counts (+added -removed ~changed)

