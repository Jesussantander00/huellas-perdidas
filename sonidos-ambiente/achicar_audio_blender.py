# Pasa un sonido a MP3 mono liviano para el juego (usa el mezclador de audio de Blender).
# Uso: blender -b --factory-startup -P achicar_audio_blender.py -- <entrada> <salida.mp3> <kbps>
import bpy, sys, os
ent, sal, kbps = sys.argv[sys.argv.index("--") + 1:][:3]
esc = bpy.context.scene
esc.sequence_editor_create()
s = esc.sequence_editor.strips.new_sound("a", ent, 1, 1) if hasattr(esc.sequence_editor, "strips") else esc.sequence_editor.sequences.new_sound("a", ent, 1, 1)
esc.render.fps = 30
esc.frame_start = 1; esc.frame_end = s.frame_final_end - 1
bpy.ops.sound.mixdown(filepath=sal, container='MP3', codec='MP3', bitrate=int(kbps), accuracy=1024, format='S16', mixrate=44100, split_channels=False)
print("AUDIO_OK", os.path.getsize(sal) // 1024, "KB", round((esc.frame_end) / 30, 1), "s")
