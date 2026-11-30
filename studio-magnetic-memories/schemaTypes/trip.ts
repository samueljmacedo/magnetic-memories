import {defineArrayMember, defineField, defineType} from "sanity";

export const TRIP_COLORS = [
    {title: 'Terracotta', value: '#B5573B'},
    {title: 'Sage', value: '#6F8A5B'},
    {title: 'Dusty blue', value: '#4F6D8A'},
    {title: 'Ochre', value: '#C08A2E'},
    {title: 'Plum', value: '#7A4E6E'},
    {title: 'Teal', value: '#2F7A78'},
]

export const TRAVEL_MODES = [
    {title: 'Flight', value: 'flight'},
    {title: 'Car', value: 'car'},
    {title: 'Train', value: 'train'},
    {title: 'Bus', value: 'bus'},
    {title: 'Boat', value: 'boat'},
]

/**
 * A trip is the path between journeys, in the order you travelled.
 * The map's year filter uses the start date of the trip's first journey.
 */
export const tripType = defineType({
    name: 'trip',
    type: 'document',
    title: 'Trip',
    fields: [
        defineField({
            name: 'title',
            type: 'localizedString',
        }),
        defineField({
            name: 'color',
            type: 'string',
            description: 'The colour of this trip\'s path. Trips from the same year should use different colours.',
            options: {list: TRIP_COLORS},
            initialValue: TRIP_COLORS[0].value,
            validation: (rule) => rule.required(),
        }),
        defineField({
            name: 'stops',
            type: 'array',
            description: 'In the order you travelled. Pick a journey for a city you visited, or a place for a stopover.',
            validation: (rule) => rule.min(2),
            of: [
                defineArrayMember({
                    type: 'object',
                    name: 'stop',
                    fields: [
                        defineField({
                            name: 'place',
                            type: 'reference',
                            to: [{type: 'journey'}, {type: 'place'}],
                            validation: (rule) => rule.required(),
                        }),
                        defineField({
                            name: 'travelMode',
                            title: 'How you got here',
                            description: 'Flights are drawn as dashed curves, everything else as straight lines. Leave empty on the first stop.',
                            type: 'string',
                            options: {list: TRAVEL_MODES, layout: 'radio', direction: 'horizontal'},
                        }),
                    ],
                    preview: {
                        select: {city: 'place.city', name: 'place.name', mode: 'travelMode', date: 'place.startDate'},
                        prepare: ({city, name, mode, date}) => ({
                            title: city ?? name ?? 'Choose a place',
                            subtitle: [mode, date ?? (name ? 'stopover' : undefined)].filter(Boolean).join(' · '),
                        }),
                    },
                }),
            ],
        }),
    ],
    preview: {
        select: {title: 'title.en', stops: 'stops'},
        prepare: ({title, stops}) => ({
            title: title ?? 'Untitled trip',
            subtitle: `${(stops as unknown[] | undefined)?.length ?? 0} stops`,
        }),
    },
});
