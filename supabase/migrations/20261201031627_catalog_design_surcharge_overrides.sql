alter table public.catalog_designs
  add column quality_review_fee_clp integer check (quality_review_fee_clp between 0 and 1000000),
  add column front_large_clp integer check (front_large_clp between 0 and 1000000),
  add column front_pocket_clp integer check (front_pocket_clp between 0 and 1000000),
  add column back_large_clp integer check (back_large_clp between 0 and 1000000),
  add column arm_clp integer check (arm_clp between 0 and 1000000);

comment on column public.catalog_designs.quality_review_fee_clp is
  'Tarifa de revisión del diseño en CLP. NULL hereda la tarifa general vigente, igual que las tarifas de estampado.';
