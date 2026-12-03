import { thematicCollections } from '@/data/catalog'
import { getArtifact } from '@/data/artifacts'
import { useMuseumStore } from '@/store/museumStore'

export function ThematicDirectory() {
  const openArtifact = useMuseumStore((state) => state.openArtifact)
  return (
    <section className="thematic-directory" aria-labelledby="thematic-directory-title">
      <h2 id="thematic-directory-title">Ten ways to explore humanity</h2>
      <p>These collections connect the archive by theme. Dedicated gallery experiences are still being developed.</p>
      <div className="thematic-list">{thematicCollections.map((collection) => (
        <details key={collection.id}>
          <summary>{collection.title}<span>{collection.artifactIds.length ? `${collection.artifactIds.length} exhibit${collection.artifactIds.length === 1 ? '' : 's'}` : 'In development'}</span></summary>
          {collection.artifactIds.length ? collection.artifactIds.map((id) => {
            const artifact = getArtifact(id)
            return artifact ? <button className="text-button" key={id} onClick={() => openArtifact(id)}>{artifact.year} · {artifact.title}</button> : null
          }) : <p>No exhibit is available in this collection yet. Explore another theme or return to the annual archive.</p>}
        </details>
      ))}</div>
    </section>
  )
}
