---
layout: single
title: "MATH 316 — Applied Ordinary Differential Equations"
description: "Applied Ordinary Differential Equations syllabus, lecture notes, and learning resources, including Laplace transforms and linear systems."
permalink: /teaching/math-316/
author_profile: true
---

**University of New Mexico · 3 credit hours**

An introduction to ordinary differential equations, their analytical solutions, and models of phenomena in the physical and natural sciences.

This is a **semester-independent course overview**. Official meeting times, assessment details, and policies are specified separately for each offering.

<nav class="course-unit-nav" aria-label="On this page">
  <a href="#syllabus">Syllabus</a>
  <a href="#lecture-materials">Lecture materials</a>
  <a href="#interactive-tools">Interactive tools</a>
</nav>

<details class="course-section" id="syllabus" name="course-sections">
  <summary><span class="course-section__title">Course syllabus</span></summary>
  <div class="course-section__body" markdown="1">

### 1. Course information

**Course:** MATH 316 — Applied Ordinary Differential Equations  
**Institution:** University of New Mexico  
**Credits:** 3  

The course emphasizes how differential equations arise from models, how their solutions are constructed, and how solution behavior can be understood qualitatively.

### 2. Learning objectives

By the end of the course, students should be able to:

- Recognize and solve separable and first-order linear differential equations.
- Interpret direction fields, equilibria, autonomous equations, and stability.
- Construct and analyze simple mathematical models, including population and spring–mass systems.
- Solve second-order linear equations using characteristic roots and undetermined coefficients.
- Use Laplace transforms to solve initial-value problems with continuous, piecewise, and impulsive forcing.
- Solve two-dimensional linear systems using eigenvalues and eigenvectors, and sketch phase portraits.
- Analyze equilibria and local behavior in selected nonlinear systems.

### 3. Course materials and prerequisites

**Prerequisite:** MATH 1522 (Calculus II). Calculus III may be taken before or concurrently, subject to the current UNM course requirements.

**Textbook:** J. David Logan, *A First Course in Differential Equations*, 3rd edition (textbook from a recent coordinated offering).

**Course resources:** Notes, weekly assignments, announcements, and grades are distributed through UNM Canvas for each semester.

### 4. Assessment and grading

The following is a representative grading breakdown, not a promise that future offerings will use the same weights.

| Assessment | Weight |
|:--|--:|
| Weekly homework | 14% |
| Instructor discretion / participation | 4% |
| Four midterm exams | 60% |
| Cumulative final exam | 22% |

**Homework:** Regular written assignments provide practice with solution methods and modeling. Solutions should be legible, logically organized, and submitted according to the current course instructions.

**Exams:** Timed written exams evaluate solution techniques, conceptual reasoning, and interpretation. The final exam is cumulative. Exact examination dates, permitted materials, grading rules, and any dropped scores are semester-specific.

  </div>
</details>

<details class="course-section" id="lecture-materials" name="course-sections" open>
  <summary><span class="course-section__title">Lecture materials</span></summary>
  <div class="course-section__body" markdown="1">

Lecture notes are organized by chapter and lesson, with PDFs for all five chapters. The method of undetermined coefficients (Section 2.6) is available as two separate parts or as one combined PDF.

{% include course-lecture-materials.html units=site.data.math316.units link_label="View notes" %}

  </div>
</details>

<h2 id="interactive-tools">Interactive tools</h2>

[**Scalar ODE Explorer**]({{ '/tools/scalar-ode/' | relative_url }}) — Plot normalized direction fields for **x′ = f(x,t)**, click to add numerical solutions, and export figures to TikZ.

[**Linear Systems Explorer**]({{ '/tools/linear-systems/' | relative_url }}) — Plot direction fields for **x′ = Ax**, change the matrix, and click to trace solution trajectories. Includes sample portraits, eigenvalues, and real eigendirections.

[Nonlinear Systems Explorer]({{ "/tools/nonlinear-systems/" | relative_url }}) — Enter two functions, explore direction fields and nullclines, and click to trace trajectories. Includes pendulum, saddle and spiral, and saddle and node examples.

[**Pendulum Simulator**]({{ "/tools/pendulum/" | relative_url }}) — Animate a pendulum alongside its phase-plane trajectory and angle-versus-time plot. Compare damping presets or choose your own initial conditions.

[Back to Teaching]({{ '/teaching/' | relative_url }})

<script defer src="{{ '/assets/js/course-accordion.js' | relative_url }}"></script>
