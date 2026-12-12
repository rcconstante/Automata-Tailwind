import React, { useEffect } from 'react';
import { Link, useParams, Navigate } from 'react-router-dom';
import {
  ArrowLeft02Icon,
  ArrowRight02Icon,
  Clock01Icon,
} from '@hugeicons/core-free-icons';
import { AppIcon } from '../components/AppIcon';
import { ARTICLES } from './Articles';

export default function Article() {
  const { id } = useParams<{ id: string }>();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const article = ARTICLES.find((a) => a.id === id);
  if (!article) {
    return <Navigate to="/articles" replace />;
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] dark:bg-[#0B0F17] py-14 lg:py-20">
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/articles"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 mb-8"
        >
          <AppIcon icon={ArrowLeft02Icon} size={14} />
          <span>Back to Articles</span>
        </Link>

        <div className="flex items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400 mb-4">
          <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-semibold">
            {article.category}
          </span>
          <span>{article.date}</span>
          <span className="inline-flex items-center gap-1">
            <AppIcon icon={Clock01Icon} size={13} />
            {article.readTime}
          </span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight mb-4">
          {article.title}
        </h1>
        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 leading-relaxed pb-8 border-b border-slate-200/80 dark:border-slate-800">
          {article.excerpt}
        </p>

        <div
          className="prose-article pt-8"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />

        {article.exampleId && (
          <div className="mt-10 p-6 rounded-2xl border border-teal-200/80 dark:border-teal-900 bg-teal-50/50 dark:bg-teal-950/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Explore the companion machine interactively
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Step through inputs, edit states, and run conversions inside Statecraft Studio.
              </div>
            </div>
            <Link
              to={`/simulator?example=${article.exampleId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-600 text-white text-xs font-semibold shrink-0 transition-colors"
            >
              <span>Open in Studio</span>
              <AppIcon icon={ArrowRight02Icon} size={14} />
            </Link>
          </div>
        )}
      </article>
    </div>
  );
}
