// Pointer lesson notes UI.
    /**
     * Show the pointer lesson notes and a C++ example in a dismissible overlay.
     */
export function showPointerNotes(scene) {
        const w = scene.scale.width, h = scene.scale.height;
        const panelWidth = Math.min(1000, w - 40), panelHeight = Math.min(630, h - 40);
        const left = (w - panelWidth) / 2, top = (h - panelHeight) / 2;
        const popup = scene.add.container(0, 0).setDepth(1000);
        popup.add(scene.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0.75).setInteractive());
        popup.add(scene.add.rectangle(w / 2, h / 2, panelWidth, panelHeight, 0xf2dfb8).setStrokeStyle(6, 0x4a3020));
        popup.add(scene.add.text(w / 2, top + 28, 'C++ POINTER NOTES', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '32px', fontStyle: 'bold', color: '#38271d' }).setOrigin(0.5));
        popup.add(scene.add.text(left + 38, top + 82, 'A pointer is a variable that stores the memory address of another variable.\nThe & operator gets an address. The * operator declares a pointer or reads\nthe value stored at that address.', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '20px', color: '#38271d', lineSpacing: 8, wordWrap: { width: panelWidth - 76 } }));
        popup.add(scene.add.text(left + 38, top + 198, 'Example:\n#include <iostream>\nusing namespace std;\n\nint main() {\n    int number = 10;\n    int* pointer = &number;\n    cout << *pointer;  // Prints 10\n    return 0;\n}', { fontFamily: 'Consolas', fontSize: '18px', color: '#38271d', lineSpacing: 4, wordWrap: { width: panelWidth - 76, useAdvancedWrap: true } }));
        popup.add(scene.add.text(left + 38, top + panelHeight - 98, 'Tip: Initialize unused pointers safely with nullptr.\nNever dereference a pointer that does not refer to a valid address.', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '18px', color: '#38271d', lineSpacing: 6, wordWrap: { width: panelWidth - 76 } }));
        const close = scene.add.text(w / 2, top + panelHeight - 28, 'CLOSE', { fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '21px', color: '#ffffff', backgroundColor: '#873d32', padding: { x: 20, y: 9 } }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        close.on('pointerdown', () => popup.destroy()); popup.add(close);
    }

