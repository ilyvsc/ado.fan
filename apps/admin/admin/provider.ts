import type { BaseRecord, CrudSort, DataProvider, LogicalFilter } from "@refinedev/core";

import { isString } from "@/lib/guards";

import {
  adminCreateAlbum,
  adminDeleteAlbum,
  adminGetAlbum,
  adminListAlbums,
  adminUpdateAlbum,
} from "./actions/albums";
import {
  adminCreateSong,
  adminDeleteSong,
  adminGetSong,
  adminListSongs,
  adminUpdateSong,
} from "./actions/songs";
import { albumFormSchema } from "./schemas/albums";
import { songFormSchema } from "./schemas/songs";

export type ListFilter = Pick<LogicalFilter, "field" | "operator" | "value">;

interface ListParams {
  page: number;
  pageSize: number;
  search?: string | undefined;
  filters?: Array<ListFilter> | undefined;
  sorters?: Array<CrudSort> | undefined;
}

interface ResourceHandlers {
  getList: (params: ListParams) => Promise<{ data: Array<BaseRecord>; total: number }>;
  getOne: (id: string) => Promise<BaseRecord>;
  create: <TVariables>(variables: TVariables) => Promise<BaseRecord>;
  update: <TVariables>(id: string, variables: TVariables) => Promise<BaseRecord>;
  deleteOne: (id: string) => Promise<BaseRecord>;
}

const registry = {
  albums: {
    getList: (params) => adminListAlbums(params),
    getOne: (id) => adminGetAlbum(id),
    create: (vars) => adminCreateAlbum(albumFormSchema.parse(vars)),
    update: (id, vars) => adminUpdateAlbum(id, albumFormSchema.parse(vars)),
    deleteOne: (id) => adminDeleteAlbum(id),
  },
  songs: {
    getList: (params) => adminListSongs(params),
    getOne: (id) => adminGetSong(id),
    create: (vars) => adminCreateSong(songFormSchema.parse(vars)),
    update: (id, vars) => adminUpdateSong(id, songFormSchema.parse(vars)),
    deleteOne: (id) => adminDeleteSong(id),
  },
} satisfies Record<string, ResourceHandlers>;

function isKnownResource(resource: string): resource is keyof typeof registry {
  return Object.hasOwn(registry, resource);
}

function getHandlers(resource: string): ResourceHandlers {
  if (!isKnownResource(resource)) {
    throw new Error(`Resource not registered: ${resource}`);
  }
  return registry[resource];
}

function asRecord<TData extends BaseRecord>(record: BaseRecord): TData {
  return record as TData;
}

export const adminDataProvider: DataProvider = {
  getList: async ({ resource, pagination, filters, sorters }) => {
    const logical = (filters ?? []).filter((f): f is LogicalFilter => "field" in f);
    const searchValue: unknown = logical.find((f) => f.field === "q")?.value;
    const fieldFilters = logical.filter((f) => f.field !== "q");
    const { data, total } = await getHandlers(resource).getList({
      page: pagination?.currentPage ?? 1,
      pageSize: pagination?.pageSize ?? 20,
      search: isString(searchValue) ? searchValue : undefined,
      filters: fieldFilters.length ? fieldFilters : undefined,
      sorters: sorters?.length ? sorters : undefined,
    });
    return { data: data.map((record) => asRecord(record)), total };
  },

  getOne: async ({ resource, id }) => ({
    data: asRecord(await getHandlers(resource).getOne(String(id))),
  }),

  create: async ({ resource, variables }) => ({
    data: asRecord(await getHandlers(resource).create(variables)),
  }),

  update: async ({ resource, id, variables }) => ({
    data: asRecord(await getHandlers(resource).update(String(id), variables)),
  }),

  deleteOne: async ({ resource, id }) => ({
    data: asRecord(await getHandlers(resource).deleteOne(String(id))),
  }),

  getApiUrl: () => "/admin",
};
