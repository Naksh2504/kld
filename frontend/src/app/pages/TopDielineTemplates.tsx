import React from 'react';
import { ArrowRight } from 'lucide-react';
import './TopDielineTemplates.css';

const categories = [
  {
    id: 'folding',
    title: 'Folding Box Templates',
    icon: (
      <img src="/images/dielines/folding.svg" alt="Folding Box Dieline" className="dieline-img" />
    )
  },
  {
    id: 'tuck_end',
    title: 'Tuck End Box Templates',
    icon: (
      <img src="/images/dielines/tuck_end.svg" alt="Tuck End Box Dieline" className="dieline-img" />
    )
  },
  {
    id: 'paper_bag',
    title: 'Paper Bag Templates',
    icon: (
      <img src="/images/dielines/paper_bag.svg" alt="Paper Bag Dieline" className="dieline-img" />
    )
  },
  {
    id: 'box_lid',
    title: 'Box with Lid Templates',
    icon: (
      <img src="/images/dielines/box_lid.svg" alt="Box with Lid Dieline" className="dieline-img" />
    )
  },
  {
    id: 'display_box',
    title: 'Display Box Templates',
    icon: (
      <img src="/images/dielines/display_box.svg" alt="Display Box Dieline" className="dieline-img" />
    )
  },
  {
    id: 'tray_box',
    title: 'Tray Box Templates',
    icon: (
      <img src="/images/dielines/tray_box.svg" alt="Tray Box Dieline" className="dieline-img" />
    )
  },
  {
    id: 'rigid_box',
    title: 'Rigid Box Templates',
    icon: (
      <img src="/images/dielines/rigid_box.svg" alt="Rigid Box Dieline" className="dieline-img" />
    )
  },
  {
    id: 'envelope',
    title: 'Envelope Templates',
    icon: (
      <img src="/images/dielines/envelope.svg" alt="Envelope Dieline" className="dieline-img" />
    )
  }
];

interface Props {
  onNavigate?: (category: string) => void;
  showExploreButton?: boolean;
  searchQuery?: string;
}

export default function TopDielineTemplates({ onNavigate, showExploreButton = true, searchQuery = '' }: Props) {
  const filteredCategories = categories.filter(cat => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return cat.title.toLowerCase().includes(q) || cat.id.toLowerCase().includes(q);
  });

  const displayCategories = filteredCategories.length > 0 ? filteredCategories : categories;

  return (
    <section id="top-dielines" className="py-12 bg-white font-sans">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8">
        
        {/* Section Header */}
        <div className="mb-8">
          <h2 className="text-[28px] md:text-[34px] font-bold tracking-tight text-zinc-900">
            Top dieline template categories
          </h2>
        </div>

        {/* 4x2 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayCategories.map((cat, i) => (
            <a
              href="#"
              key={cat.id || i}
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) {
                  onNavigate(cat.id);
                }
              }}
              className="dieline-card group"
            >
              <div className="dieline-card-left">
                <h3 className="dieline-card-title">
                  {cat.title}
                </h3>
                <div className="dieline-card-arrow">
                  <ArrowRight className="w-4 h-4 text-zinc-900 stroke-[2.5]" />
                </div>
              </div>
              <div className="dieline-card-preview">
                {cat.icon}
              </div>
            </a>
          ))}
        </div>

        {/* Centered Explore Button */}
        {showExploreButton && (
          <div className="mt-10 flex justify-center">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) onNavigate('all');
              }}
              className="inline-flex items-center gap-2.5 px-6 py-3 rounded-lg text-[14px] font-semibold bg-zinc-900 text-white hover:bg-black transition-colors shadow-sm"
            >
              View 3000+ dieline templates <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

