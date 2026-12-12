//% color=#8054B3 icon="\uf2c2" block="RFID Lab"
namespace RFIDLab {
    let authorised = ""
    let ready = false
    function readReg(reg: number): number {
        pins.digitalWritePin(DigitalPin.P16, 0)
        pins.spiWrite(0x80 | ((reg << 1) & 0x7E))
        let v = pins.spiWrite(0)
        pins.digitalWritePin(DigitalPin.P16, 1)
        return v
    }
    function writeReg(reg: number, v: number) {
        pins.digitalWritePin(DigitalPin.P16, 0)
        pins.spiWrite((reg << 1) & 0x7E)
        pins.spiWrite(v)
        pins.digitalWritePin(DigitalPin.P16, 1)
    }
    //% block="initialise RFID reader" weight=100
    export function init() {
        pins.digitalWritePin(DigitalPin.P16, 1)
        pins.digitalWritePin(DigitalPin.P8, 0)
        basic.pause(50)
        pins.digitalWritePin(DigitalPin.P8, 1)
        basic.pause(100)
        pins.spiPins(DigitalPin.P15, DigitalPin.P14, DigitalPin.P13)
        pins.spiFormat(8, 0)
        pins.spiFrequency(100000)
        writeReg(1, 15)
        basic.pause(100)
        writeReg(0x2A, 0x8D)
        writeReg(0x2B, 0x3E)
        writeReg(0x2C, 0)
        writeReg(0x2D, 30)
        writeReg(0x15, 0x40)
        writeReg(0x11, 0x3D)
        writeReg(0x14, readReg(0x14) | 3)
        ready = true
    }
    function exchange(data: number[], bits: number): number[] {
        writeReg(1, 0)
        writeReg(4, 0x7F)
        writeReg(0x0A, 0x80)
        writeReg(0x0D, bits)
        for (let v of data) writeReg(9, v)
        writeReg(1, 0x0C)
        writeReg(0x0D, bits | 0x80)
        let irq = 0
        for (let i = 0; i < 50; i++) {
            irq = readReg(4)
            if ((irq & 0x30) != 0 || (irq & 1) != 0) break
            basic.pause(1)
        }
        writeReg(0x0D, bits)
        let result: number[] = []
        if ((irq & 0x20) != 0 && (readReg(6) & 0x1B) == 0) {
            let count = readReg(0x0A)
            for (let i = 0; i < count; i++) result.push(readReg(9))
        }
        return result
    }
    function crc(data: number[]): number[] {
        writeReg(1, 0)
        writeReg(5, 4)
        writeReg(0x0A, 0x80)
        for (let v of data) writeReg(9, v)
        writeReg(1, 3)
        for (let i = 0; i < 50; i++) {
            if ((readReg(5) & 4) != 0) {
                writeReg(1, 0)
                return [readReg(0x22), readReg(0x21)]
            }
            basic.pause(1)
        }
        writeReg(1, 0)
        return []
    }
    function hex(v: number): string {
        let d = "0123456789ABCDEF"
        return d.charAt((v >> 4) & 15) + d.charAt(v & 15)
    }
    //% block="read RFID card ID" weight=90
    export function readCardID(): string {
        if (!ready) return ""
        // Reset RF field so repeated scans start with an idle card.
        writeReg(0x14, readReg(0x14) & 0xFC)
        basic.pause(10)
        writeReg(0x14, readReg(0x14) | 3)
        basic.pause(10)
        if (exchange([0x52], 7).length != 2) return ""
        let uid = ""
        for (let level of [0x93, 0x95]) {
            let data = exchange([level, 0x20], 0)
            if (data.length != 5) return ""
            if ((data[0] ^ data[1] ^ data[2] ^ data[3]) != data[4]) return ""
            let selection = [level, 0x70]
            for (let v of data) selection.push(v)
            let c = crc(selection)
            if (c.length != 2) return ""
            selection.push(c[0])
            selection.push(c[1])
            let sak = exchange(selection, 0)
            if (sak.length != 3) return ""
            for (let i = data[0] == 0x88 ? 1 : 0; i < 4; i++) uid += hex(data[i])
            if ((sak[0] & 4) == 0) return uid
        }
        return ""
    }
    //% block="RFID card detected?" weight=80
    export function cardDetected(): boolean {
        return readCardID() != ""
    }
    //% block="set authorised RFID card ID to %id" weight=70
    //% id.defl="12345678"
    export function setAuthorised(id: string) {
        authorised = id
    }
    //% block="RFID card is authorised?" weight=60
    export function isAuthorised(): boolean {
        let id = readCardID()
        return id != "" && id == authorised
    }
    //% block="show RFID card ID" weight=50
    export function showCardID() {
        let id = readCardID()
        if (id == "") basic.showIcon(IconNames.No)
        else {
            serial.writeLine("Card UID: " + id)
            basic.showString(id)
        }
    }
}
