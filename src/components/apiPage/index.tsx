import './styles.scss';

import {bundleMDX} from 'mdx-bundler';
import {Fragment, ReactElement, useMemo} from 'react';
import {type API, type APIParameter} from 'sentry-docs/build/resolveOpenAPI';
import {getMDXComponent} from 'sentry-docs/getMDXComponent';
import {mdxComponents} from 'sentry-docs/mdxComponents';
import remarkCodeTabs from 'sentry-docs/remark-code-tabs';
import remarkCodeTitles from 'sentry-docs/remark-code-title';

import {ApiExamples} from '../apiExamples/apiExamples';
import {DocPage} from '../docPage';
import {SmartLink} from '../smartLink';

// Nested descriptions longer than this keep their first paragraph visible and
// collapse the rest, so a field like a widget query's `aggregates` doesn't push its
// siblings off the screen.
const COLLAPSE_DESCRIPTION_LENGTH = 300;

// Descriptions come from serializer help text and docstrings, which aren't written
// as MDX: text like `x + w <= 6` fails to compile. Show those as plain text instead
// of failing the whole page.
function parseDescription(source: string): Promise<ReactElement> {
  return parseMarkdown(source).catch(() => <p>{source}</p>);
}

function ParamDescription({
  description,
  collapsible,
}: {
  collapsible: boolean;
  description: string;
}) {
  const breakIndex = description.indexOf('\n\n');
  if (
    !collapsible ||
    description.length <= COLLAPSE_DESCRIPTION_LENGTH ||
    breakIndex < 0
  ) {
    return parseDescription(description);
  }
  return (
    <Fragment>
      {parseDescription(description.slice(0, breakIndex))}
      <details className="api-param-more">
        <summary>Show more</summary>
        {parseDescription(description.slice(breakIndex + 2))}
      </details>
    </Fragment>
  );
}

function Params({params, depth = 0}: {params: APIParameter[]; depth?: number}) {
  return (
    <dl className={depth > 0 ? 'api-params api-params-nested' : 'api-params'}>
      {params.map(param => {
        return (
          <Fragment key={param.name}>
            <dt>
              <div>
                <code data-index>{param.name}</code>{' '}
                {!!param.schema?.type && (
                  <em>
                    ({param.schema.type}
                    {param.schema.items?.type && `(${param.schema.items.type})`})
                  </em>
                )}
                {param.experimental && (
                  <span
                    className="ml-2 align-middle text-xs font-medium px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                    title="This parameter is under active development and may change."
                  >
                    Experimental
                  </span>
                )}
              </div>
              {!!param.required && <div className="required">REQUIRED</div>}
            </dt>

            {/* Always emit a <dd>, even an empty one: the markdown export turns a run of
                <dt>s with no <dd> between them into one list item with a nested list. */}
            <dd>
              {param.schema?.enum && (
                <Fragment>
                  <b>choices</b>:
                  <ul>
                    {param.schema?.enum.map(e => (
                      <li key={e}>
                        <code>{e}</code>
                      </li>
                    ))}
                  </ul>
                </Fragment>
              )}
              {param.schema?.items?.enum && (
                <Fragment>
                  <b>choices</b>:
                  <ul>
                    {param.schema?.items?.enum.map(e => (
                      <li key={e}>
                        <code>{e}</code>
                      </li>
                    ))}
                  </ul>
                </Fragment>
              )}
              {param.description && (
                <ParamDescription
                  description={param.description}
                  collapsible={depth > 0}
                />
              )}
              {!!param.children?.length && (
                <details className="api-param-children">
                  <summary>
                    Show {param.children.length}{' '}
                    {param.children.length === 1 ? 'property' : 'properties'}
                  </summary>
                  <Params params={param.children} depth={depth + 1} />
                </details>
              )}
            </dd>
          </Fragment>
        );
      })}
    </dl>
  );
}

const getScopes = (data, securityScheme) => {
  const obj = data.security.find(e => e[securityScheme]);
  return obj[securityScheme];
};

// https://stackoverflow.com/a/38137700
function cssToObj(css) {
  const obj = {};
  const s = css
    .toLowerCase()
    .replace(/-(.)/g, function (_, g) {
      return g.toUpperCase();
    })
    .replace(/;\s?$/g, '')
    .split(/:|;/g);
  for (let i = 0; i < s.length; i += 2) {
    obj[s[i].replace(/\s/g, '')] = s[i + 1].replace(/^\s+|\s+$/g, '');
  }
  return obj;
}

async function parseMarkdown(source: string): Promise<ReactElement> {
  // Source uses string styles, but MDX requires object styles.
  source = source.replace(/style="([^"]+)"/g, (_, style) => {
    return `style={${JSON.stringify(cssToObj(style))}}`;
  });
  const {code} = await bundleMDX({
    source,
    cwd: process.cwd(),
    mdxOptions(options) {
      options.remarkPlugins = [remarkCodeTitles, remarkCodeTabs];
      return options;
    },
    esbuildOptions: options => {
      options.loader = {
        ...options.loader,
        '.js': 'jsx',
      };
      return options;
    },
  });
  function MDXLayoutRenderer({mdxSource, ...rest}) {
    const MDXLayout = useMemo(() => getMDXComponent(mdxSource), [mdxSource]);
    return <MDXLayout components={mdxComponents()} {...rest} />;
  }
  return <MDXLayoutRenderer mdxSource={code} />;
}

type Props = {
  api: API;
};

export function ApiPage({api}: Props) {
  const frontMatter = {
    title: api.name,
  };
  const authTokenScopes = api.security?.length ? getScopes(api, 'auth_token') : [];
  return (
    <DocPage frontMatter={frontMatter} notoc fullWidth>
      {api.experimental && (
        <div className="flex items-center gap-2 mb-4">
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200">
            Experimental
          </span>
          <span className="text-sm text-gray-600 dark:text-gray-300">
            This API is under active development and may change.
          </span>
        </div>
      )}
      <div className="flex">
        <div className="w-full">
          <div className="api-block">
            <div className="api-block-header request">
              <span className="api-request-block-verb">{api.method.toUpperCase()}</span>{' '}
              <span>{api.apiPath}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex flex-col md:flex-row gap-4">
        <div className="w-full md:w-1/2">
          {api.summary && api.summary !== api.name && <p>{api.summary}</p>}

          {api.descriptionMarkdown && parseMarkdown(api.descriptionMarkdown)}

          {!!api.pathParameters.length && (
            <div className="api-info-row">
              <h3>Path Parameters</h3>
              <Params params={api.pathParameters} />
            </div>
          )}

          {!!api.queryParameters.length && (
            <div className="api-info-row">
              <h3>Query Parameters:</h3>
              <Params params={api.queryParameters} />
            </div>
          )}

          {!!api.bodyParameters.length && (
            <div className="api-info-row">
              <h3>Body Parameters</h3>
              <Params params={api.bodyParameters} />
            </div>
          )}

          {api.security?.length && (
            <div className="api-info-row">
              <h3>Scopes</h3>

              <div>
                <div>
                  {'You need to '}
                  <SmartLink to="/api/auth">
                    authenticate via bearer auth token.
                  </SmartLink>
                </div>
                {authTokenScopes.length > 0 && (
                  <Fragment>
                    <code>{'<auth_token>'}</code> requires one of the following scopes:
                  </Fragment>
                )}
              </div>

              {authTokenScopes.length > 0 && (
                <ul>
                  {authTokenScopes.map(scope => (
                    <li key={scope} style={{fontWeight: 'bold'}}>
                      <code>{scope}</code>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div className="w-full md:w-1/2">
          <ApiExamples api={api} />
        </div>
      </div>
    </DocPage>
  );
}
