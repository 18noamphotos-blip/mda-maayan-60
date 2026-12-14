import { useEffect, useState } from 'react';
import type { StudyDatabase } from '../types/study';
import { SEED_STUDY_DATABASE } from '../data/seedDatabase';

export function useStudyData() {
  const [data, setData] = useState<StudyDatabase>(SEED_STUDY_DATABASE);
  const [isLiveLoaded, setIsLiveLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('./data/study-data.json', { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('No external study-data.json yet');
        return res.json() as Promise<StudyDatabase>;
      })
      .then((json) => {
        if (active && json && Array.isArray(json.topics) && json.topics.length > 0) {
          setData(json);
          setIsLiveLoaded(true);
        }
      })
      .catch(() => {
        // Fallback smoothly to bundled seed data
      });

    return () => {
      active = false;
    };
  }, []);

  return { data, isLiveLoaded };
}
