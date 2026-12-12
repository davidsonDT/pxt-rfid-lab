# RFID Lab v1.0
MakeCode extension for RC522, single ISO 14443-A card at a time, 4- or 7-byte UID.

## Wiring
SDA/SS P16, SCK P13, MOSI P15, MISO P14, RST P8, GND GND, 3.3V 3.3V. IRQ disconnected. Never use 5V. SPI 100 kHz.

## Install
Create a public GitHub repository named pxt-rfid-lab. Upload the four files at its root. In MakeCode Extensions paste the repository URL. If necessary create a v1.0.0 release. No other RFID extension needed.

## First test
```typescript
RFIDLab.init()
input.onButtonPressed(Button.A, function () {
    RFIDLab.showCardID()
})
```
Hold card against reader and press A. Repeat with key fob.

## Access control
```typescript
RFIDLab.init()
RFIDLab.setAuthorised("12345678")
input.onButtonPressed(Button.A, function () {
    if (RFIDLab.isAuthorised()) basic.showIcon(IconNames.Yes)
    else basic.showIcon(IconNames.No)
})
```
Replace example ID with actual uppercase UID. Empty ID means no successful read. Each read block performs a fresh scan; avoid simultaneous calls. For classroom prototypes only: UID matching is not secure authentication.

## Validation status
Based on hardware-confirmed standalone code. Extension packaging and added RF field reset for repeat scans have not been compiled or hardware-tested. Test on the physical micro:bit, not simulator.
