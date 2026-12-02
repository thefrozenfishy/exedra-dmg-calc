# Version diff 3.25.0 -> 3.25.1 (generated 2026-12-02T18:28:05)

## Client binaries (Senbei output)

- `GameAssembly.unpack.dll`: 140279808 -> 140283904 bytes, **CODE CHANGED**; PE timestamp 2026-11-20T03:39:15Z -> 2026-12-01T11:23:39Z
  - section `.text`: changed, 1518 pages, 233430 bytes
  - section `il2cpp`: changed, 22034 pages, None bytes
  - section `.rdata`: changed, 5825 pages, 11913811 bytes
  - section `.data`: changed, 1668 pages, 2417461 bytes
  - section `.pdata`: changed, 1233 pages, 2101507 bytes
  - section `_RDATA`: changed, 760 pages, 1646545 bytes
  - section `.reloc`: changed, 1 pages, 1163 bytes
- `MadokaExedra.unpack.exe`: 1044480 -> 1044480 bytes, **code identical** (only data/resource/debug sections differ); PE timestamp 2025-09-26T11:16:27Z -> 2025-09-26T11:16:27Z
  - section `.rsrc`: changed, 52 pages, 157407 bytes
  - section `.reloc`: changed, 1 pages, 1813 bytes

## global-metadata.dat
- v31, 33711 string literals; version literals ['2.1.1', '2.1.2', '2.23.136', '3.2.6', '3.2.8', '3.25.1']
- vs 3.25.0's global-metadata.dat: changed sections ['stringLiteralData', 'string', 'events', 'properties', 'methods', 'parameterDefaultValues', 'fieldDefaultValues', 'fieldAndParameterDefaultValueData', 'fieldMarshaledSizes', 'parameters', 'fields', 'genericParameters', 'genericContainers', 'vtableMethods', 'typeDefinitions', 'images', 'assemblies', 'attributeData', 'attributeDataRange']
- literals gone since the old dump: ['3.25.0']
- literals not in the old dump (1; Il2CppDumper omits unreferenced ones, so most of these are not new): ['3.25.1']

## Master data: `HEAD` -> `HEAD`

### Balance changes
- none (no existing skill/passive row changed)
### Effect types used by new skill/passive rows (engine coverage)
- 0 types; not plainly covered: none
### Per-file counts (+added -removed ~changed)

