---
title: "Un test que no puede fallar no prueba nada"
summary: "Un test en verde puede decir dos cosas: que el código funciona o que el test no está mirando. Desde afuera se ven igual."
key: "test-that-cannot-fail"
draft: false
date: 2026-12-28
topic: agents
---

Un test en verde puede decir dos cosas: que el código funciona o que el test no está mirando. Desde afuera se ven igual.

**El caso.** Barrilete copia notas de un proyecto para que las lean sus agentes. Una regla de esa copia es no traer enlaces, porque un enlace puede apuntar a las notas de otro proyecto.

El código cumplía la regla y tenía su test:

```bash
[ ! -L "$copia/enlace" ]   # «no copia un enlace»
```

Pasaba. En la revisión, un agente sacó a propósito la protección y volvió a correr todo. **Los 209 casos siguieron en verde.**

Sin la protección, el programa seguía el enlace y copiaba el contenido ajeno como un archivo común. El test preguntaba "¿hay un enlace?". No lo había. Había algo peor: el texto que no tenía que estar.

**El error.** El test miraba la forma y no el daño. La pregunta correcta era si había llegado contenido de otro proyecto:

```bash
[ -f "$copia/nota" ]      # la copia se hizo
[ ! -e "$copia/enlace" ]
[ ! -L "$copia/enlace" ]
! grep -rq "Hecho de otro proyecto" "$copia"
```

**La práctica.** Para cada test que protege algo importante:
1. Rompé a propósito lo que protege.
2. Corré el test.
3. Si sigue en verde, arreglá el test antes que nada.

Es una versión manual de lo que se conoce como *mutation testing*. No hace falta aplicarlo a todo: alcanza con empezar por lo que no te podés permitir que falle.

**Por qué importa más con agentes.** Un agente puede escribir el código y sus tests en la misma sesión. Si entendió mal el problema, puede entenderlo igual de mal en los dos lados, y todo queda en verde. Por eso Barrilete pide ver el test fallar antes de escribir el código, y otra sesión lo revisa después.

**El límite.** Romper el código muestra que un test detecta *esa* rotura. No muestra que estén todos los tests que hacen falta.
