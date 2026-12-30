# Interface feedback

pip.wav is an original, 70 ms synthesised button sound for this portfolio.
The generator is in tools/sound.mjs. No samples or third-party music are used
for the interface. Sound starts off on every visit. Project films are original
portfolio media, played only on request with their own native volume controls.

trap.wav is an original mono sound sprite generated in tools/foley.mjs.
Its cues are a filtered-noise sigh, a short spring impulse, a granular paper
crack and an air rush. They load only after opting in. No samples were used.

# Interactive score

Three original instrumental layers generated with OpenAI Sound for this
portfolio. Each loop is 20 seconds long (eight bars at 96 BPM) and centres
on D. The warm pad (paper.mp3) starts alone. The plucked synth (spring.mp3)
joins in the Void, and percussion (ink.mp3) builds through the worlds to
the boss. The pad uses a 1.25 second overlap at the seam. Short edge fades
soften the other loops. All are encoded as 48 kHz, 96 kbps MP3s.

src/app/audio.ts schedules the three buffers on one Web Audio clock and
crossfades their levels as the route changes. Short movement, collection
and launch cues use original sine and triangle oscillators with stereo pan.
Music is silent by default and pauses for dialogs, hidden tabs and films.
No external music services, recordings or sample libraries are required.
