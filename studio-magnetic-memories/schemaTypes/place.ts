import {defineField, defineType} from "sanity";

/**
 * A place you only passed through, such as your home city or an airport stopover.
 * It shows as a small dot on a trip's path, never as a pin, and it doesn't count in the map stats.
 */
export const placeType = defineType({
    name: 'place',
    type: 'document',
    title: 'Place (stopover)',
    fields: [
        defineField({
            name: 'name',
            type: 'string',
            description: 'For example "Lisbon" or "Belo Horizonte".',
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: 'country',
            type: 'string',
        }),
        defineField({
            name: 'location',
            type: 'geopoint',
            validation: (rule) => rule.required(),
        }),
    ],
    preview: {
        select: {title: 'name', subtitle: 'country'},
    },
});
