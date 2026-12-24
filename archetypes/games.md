+++
title = '{{ replace .File.ContentBaseName "-" " " | title }}'
date = '{{ .Date }}'
draft = true
description = 'One or two sentences on what the player does.'
images = ['cover.jpg']

[params]
order = 99
cover = 'cover.jpg'
cover_alt = 'What the picture shows.'
needs = 'A computer with a keyboard'
game_language = 'English'
download = 'About 1 MB'

[[params.controls]]
keys = ['←', '→']
does = 'Move'
+++
