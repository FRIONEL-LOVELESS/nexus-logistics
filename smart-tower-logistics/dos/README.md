# DOS core (FreeDOS) boot disk

`freedos722.img` is a 720 KB FreeDOS boot floppy used by the **Emulator** app of the
Smart Tower Linux theme (smarttowerlogistics.blogspot.com). It is loaded only when a
visitor presses **Boot** in the Emulator window, and runs in the browser on the
[v86](https://github.com/copy/v86) x86 emulator (BSD-2-Clause).

## What is on the disk
- FreeDOS kernel (KERNEL.SYS, 2011 build) and FreeCOM 0.82 pl 3 (COMMAND.COM) - GPL-2.0-or-later
- FDOS\ tools: ATTRIB, EDIT, HIMEM, XCOPY (FreeDOS project, GPL)
- Small test programs from the v86 project sample disk (HELLO, PI, PRIMES, CAL, CLOCK, CPULEVEL, TEST, X86TEST, SIERPINSKI), plus DEBUG, NASM (BSD-2-Clause) and VIM (Vim license)
- `README` - the original FreeDOS "Ripcord BootDisk" notice

## Changes made here
Starting image: the FreeDOS sample floppy distributed with v86 (copy.sh, `freedos722.img`).
- Removed the `GAMES\` and `DEMOS\` folders (third-party programs of mixed provenance).
- Rewrote `AUTOEXEC.BAT` to print the Smart Tower Linux greeting and drop `A:\GAMES` from PATH.
No commercial software or OS images are included.

## Source code
FreeDOS is free software. Kernel and FreeCOM source: https://www.freedos.org/ and
https://github.com/FDOS (kernel: https://github.com/FDOS/kernel, FreeCOM: https://github.com/FDOS/freecom).
FreeDOS is a trademark of Jim Hall; the name is used here only to say that this disk runs FreeDOS.
