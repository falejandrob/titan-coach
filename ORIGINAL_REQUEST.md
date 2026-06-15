# Original User Request

## Initial Request — 2026-06-15T16:33:32+02:00

Refactor the camera module in Titan Coach to support two modes (Barcode Scanner and AI visual analysis), force high-resolution camera selection, and implement client-side image compression to optimize payloads.

Working directory: C:\Users\faborjas\OneDrive - Indra\Documentos\Proyectos personales\titan-coach
Integrity mode: development

## Requirements

### R1. UI and Capture Modes
Implement a toggle selector in the camera view to switch between "Scanner Mode" (for barcodes) and "AI Mode" (manual photo capture). When in Scanner Mode, detected barcodes should be routed directly to the existing OpenFoodFacts API endpoint to retrieve the food item.

### R2. Hardware Configuration
Force the camera initialization to select the primary high-resolution lens by default, ensuring both the viewfinder and raw capture use the device's optimal resolution.

### R3. Compression Pipeline
Intercept the high-resolution image buffer when shooting in AI Mode and apply client-side compression (e.g., reducing JPEG quality or using WebP) to significantly reduce image weight before sending the payload to the Gemini API endpoint.

## Acceptance Criteria

### UI and Capture Modes
- [ ] The camera module has a visible toggle to switch between Scanner and AI modes.
- [ ] Scanning a valid barcode in Scanner Mode triggers a lookup against the OpenFoodFacts API and populates the manual entry form with the result.

### Hardware Configuration
- [ ] The camera module explicitly requests high-resolution constraints (e.g., `width: { ideal: ... }`, `facingMode: "environment"`) when requesting the media stream.

### Compression Pipeline
- [ ] The image payload sent to the `/api/analyze-food` endpoint in AI Mode is compressed client-side, reducing its overall file size before transmission.
