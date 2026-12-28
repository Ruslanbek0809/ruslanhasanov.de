---
order: 3
kind: Group studies · TU Ilmenau
title: LLM-agent hardware verification flow
tagline: "An LLM agent writes the testbench. Three other agents check the circuit outputs."
description: "A Python and LangGraph agent writes SystemVerilog testbenches. Three agents check the outputs against the specification. The main agent gives the verdict."
period: 04/2026 – 08/2026
context: "TU Ilmenau, team of 3. I contributed to all parts of the agent: design, implementation and evaluation."
badge: Team of 3
summary: "Our agent writes SystemVerilog testbenches. Three other agents vote on whether the outputs match the specification. The main agent gives the final verdict. We tested the agent on VerilogEval designs with planted faults."
tags: [Python, LangGraph, SystemVerilog]
flow: [Agent writes testbench, 3 checkers vote, Mutation testing]
highlight: "We counted a fault only if the official VerilogEval testbench detected it. A fault that both testbenches missed was excluded from the comparison."
stack: [Python, LangGraph, SystemVerilog, VerilogEval, mutation testing]
links:
  - { label: hw-verif-agent on GitHub, href: "https://github.com/Ruslanbek0809/hw-verif-agent" }
---

## Problem

A testbench can pass a correct circuit design even if it would also pass one with a fault. How could we tell whether the SystemVerilog testbenches our language model wrote would detect a fault?

## Approach

We were a team of three. I worked on the design, implementation and evaluation of the agent. We used Python and LangGraph.

From the specification the main agent writes a test plan and a testbench. The testbench applies inputs to the circuit in a simulation. The agent records the inputs and the corresponding outputs in a table.

To check the outputs, three other agents each write a Python program. When writing the program they have only the specification to go by. None of them sees the source code of the circuit. The three vote on whether the outputs agree with the specification. The main agent gives the final verdict.

## Results

We tested the agent on circuit designs from VerilogEval. For each design we could check whether the agent reported a fault in the correct version. To find out which faults it missed, we also ran the testbench on versions in which a script had introduced a fault according to a rule. Each such version is called a mutant.

We counted a mutant only if the official VerilogEval testbench detected the fault. If both testbenches missed it, it did not enter the count for that design. The code is on GitHub.
