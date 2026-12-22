// The caller supplies a validated complete package and a guarded transaction.
export async function publishReconstructed(tx, pkg, groups) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(705010) IS NULL AS locked`
  const records = Object.entries(groups).flatMap(([group, kind]) =>
    pkg[group].flatMap(record => [
      { record, kind },
      ...(kind === 'course' ? record.modules.flatMap(module =>
        module.lessons.map(lesson => ({ record: lesson, kind: 'lesson' }))) : []),
    ]))
  const supplied = new Map(records.map(({ record, kind }) => [record.publicId, { id: record.id, kind }]))
  const existing = await tx.skillorContent.findMany({ select: { id: true, publicId: true, kind: true } })
  for (const row of existing) {
    const next = supplied.get(row.publicId)
    if (!next || next.id !== row.id || next.kind !== row.kind) {
      throw new Error('Existing content identity omitted or changed; archive instead')
    }
  }
  const modules = pkg.courses.flatMap(course => course.modules)
  const moduleIds = new Set(modules.map(module => module.id))
  for (const module of await tx.skillorModule.findMany({ select: { id: true } })) {
    if (!moduleIds.has(module.id)) throw new Error('Existing module omitted; archive instead')
  }
  // Preserve historical assets and stable identities. Reorder inside one transaction.
  for (const asset of pkg.assets) {
    const data = { filename: asset.filename, mime: asset.mime, referenceText: asset.text }
    await tx.skillorAsset.upsert({ where: { id: asset.id }, create: { id: asset.id, ...data }, update: data })
  }
  await tx.$executeRaw`UPDATE public.skillor_module SET position=position+1000000`
  await tx.$executeRaw`UPDATE public.skillor_lesson SET position=position+1000000`
  for (const { record: r, kind } of records) {
    const prior = await tx.skillorContent.findUnique({ where: { id: r.id }, select: { publishedAt: true } })
    const data = {
      slug: r.slug, title: r.title, summary: r.summary, classification: r.classification,
      publication: r.publication, access: r.access, updatedAt: new Date(),
      publishedAt: prior?.publishedAt ?? (r.publication === 'published' ? new Date() : null),
      language: kind === 'course' ? r.language ?? null : null,
      level: kind === 'course' ? r.level ?? null : null,
      format: kind === 'resource' ? r.format ?? null : null,
    }
    await tx.skillorContent.upsert({
      where: { id: r.id },
      create: { id: r.id, publicId: r.publicId, kind, ...data },
      update: data,
    })
    const body = {
      markdown: r.markdown, assetId: r.assetId ?? null, practice: r.practice ?? [],
      notesMarkdown: r.notesMarkdown ?? null, solutionMarkdown: r.solutionMarkdown ?? null,
    }
    await tx.skillorBody.upsert({
      where: { contentId: r.id },
      create: { contentId: r.id, kind, ...body },
      update: body,
    })
    if (kind === 'webinar') {
      const old = await tx.skillorWebinar.findUnique({ where: { contentId: r.id } })
      const startsAt = new Date(r.startsAt), endsAt = new Date(r.endsAt)
      const sameSchedule = old && old.startsAt.getTime() === startsAt.getTime() &&
        old.endsAt.getTime() === endsAt.getTime() && old.timeZone === r.timeZone
      const schedule = { startsAt, endsAt, timeZone: r.timeZone, cancelled: !!r.cancelled,
        verifiedAt: sameSchedule ? old.verifiedAt : null }
      await tx.skillorWebinar.upsert({
        where: { contentId: r.id }, create: { contentId: r.id, ...schedule }, update: schedule,
      })
    }
  }
  for (const course of pkg.courses) {
    for (const [index, module] of course.modules.entries()) {
      const data = { courseId: course.id, title: module.title, position: index + 1, publication: module.publication }
      await tx.skillorModule.upsert({
        where: { id: module.id }, create: { id: module.id, ...data }, update: data,
      })
      for (const [lessonIndex, lesson] of module.lessons.entries()) {
        const position = { moduleId: module.id, position: lessonIndex + 1 }
        await tx.skillorLesson.upsert({
          where: { contentId: lesson.id }, create: { contentId: lesson.id, ...position }, update: position,
        })
      }
    }
  }
}
