## Week 01 – Basis

## How the agent loop works?

It is the mechanism that allows Codex don't be limited to just generate code, instead it can interact with the environment where it is working, take decisions, exec actions, check results, and correct itself iteratively.

-> Fundamental difference is a model can generate a resut, but an agent can work on a problem until achieve a result.

"En términos de arquitectura, Codex utiliza un modelo de lenguaje, la Responses API y un componente de orquestación denominado Codex Harness, responsable de gestionar este bucle"

Una analogía sencilla: el modelo es el cerebro, las herramientas son las manos y el harness es el sistema que coordina su funcionamiento.

-> **La idea fundamental**: la inteligencia de un agente no depende exclusivamente de la capacidad de su modelo, sino también de la calidad de su contexto, las herramientas disponibles, los mecanismos de retroalimentación y su capacidad para repetir el ciclo hasta obtener un resultado verificable.

## Permissions

Si el Agent Loop es el motor que le proporciona autonomía a Codex, el sandbox es la frontera que determina hasta dónde puede llegar esa autonomía. El principio fundamental es el de mínimo privilegio (Principle of Least Privilege): conceder únicamente los permisos necesarios para alcanzar el objetivo.

One of the mandatory steps these days is the agent setup, this includes define the permission the agent's harness have over the project.
